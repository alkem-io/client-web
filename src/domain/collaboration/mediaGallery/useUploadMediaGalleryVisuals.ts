import { ApolloError, useApolloClient } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { VisualType } from '@/core/apollo/generated/graphql-schema';
import {
  PostDetailDocument,
  useGalleryDetachFileMutation,
  useGalleryReorderFileMutation,
  useRequestVisualUploadMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { promiseAllSettledThrottled } from '@/core/utils/promiseAllSettledThrottled';
import { uploadNativeFile } from '@/main/crdPages/utils/uploadNativeFile';

const MAX_CONCURRENT_UPLOADS = 5;

interface MediaGalleryFormVisual {
  id?: string;
  file?: File;
  uri?: string;
  name?: string;
  altText?: string;
  visualType?: VisualType;
  sortOrder?: number;
}

interface uploadMediaGalleryVisualsParams {
  mediaGalleryId: string | undefined;
  visuals: MediaGalleryFormVisual[] | undefined;
  existingVisualIds?: string[];

  /**
   * Reupload visuals even if they have existing id, used for creating and using callout templates in Create forms
   */
  reuploadVisuals?: boolean;

  /**
   * Original sortOrder values for existing visuals (keyed by visual id).
   * When a visual's sortOrder differs from the original, every kept image is re-attached at its new sortOrder.
   */
  originalSortOrders?: Record<string, number>;
}

/**
 * A native gallery is its post (mediaGalleryId is the post id) and each image a file (a visual's id is its file id):
 * a new image is requestUpload into the post's gallery slot at its sortOrder, then the PUT that publishes and attaches
 * it (legacy addVisualToMediaGallery + uploadVisual); a removed one is detached from the gallery (legacy
 * deleteVisualFromMediaGallery); a reordered gallery re-attaches every kept image in place at its new sortOrder, keeping
 * its file and name. The native client has no global error link (#10654): each failure is reported here.
 */
const useUploadMediaGalleryVisuals = () => {
  const { t } = useTranslation();
  const notify = useNotification();
  const handleError = useApolloErrorHandler();
  const apolloClient = useApolloClient();
  const [requestUpload] = useRequestVisualUploadMutation();
  const [detachFile] = useGalleryDetachFileMutation();
  const [reorderFile] = useGalleryReorderFileMutation();
  const [uploading, setUploading] = useState(false);

  const addToGallery = (mediaGalleryId: string, file: File, sortOrder: number, alt: string) =>
    uploadNativeFile(requestUpload, { owner: mediaGalleryId, destination: 'gallery', sortOrder, alt }, file);

  const report = (results: PromiseSettledResult<unknown>[]) => {
    for (const result of results) {
      if (result.status === 'fulfilled') continue;
      if (result.reason instanceof ApolloError) handleError(result.reason);
      else notify(t('components.file-upload.file-upload-error'), 'error');
    }
  };

  const uploadMediaGalleryVisuals = async ({
    mediaGalleryId,
    visuals,
    existingVisualIds,
    reuploadVisuals,
    originalSortOrders,
  }: uploadMediaGalleryVisualsParams) => {
    if (!mediaGalleryId || !visuals) {
      return;
    }
    setUploading(true);

    // Step 1: Delete visuals that were removed (exist in existingVisualIds but not in visuals)
    const currentVisualIds = visuals?.map(v => v.id).filter(Boolean) ?? [];
    const visualsToDelete = existingVisualIds?.filter(id => !currentVisualIds.includes(id)) ?? [];

    const deleteOperations = visualsToDelete.map(visualID =>
      detachFile({ variables: { owner: mediaGalleryId, file: visualID } })
    );

    // Fetches an image from a URI and uploads it into the media gallery.
    const fetchAndCreateVisual = async (visual: MediaGalleryFormVisual, sortOrder: number) => {
      const response = await fetch(visual.uri!);
      if (!response.ok) {
        throw new Error(`Failed to fetch visual from ${visual.uri}: ${response.status} ${response.statusText}`);
      }
      const blob = await response.blob();
      const file = new File([blob], visual.name || 'visual', { type: blob.type });
      await addToGallery(mediaGalleryId, file, sortOrder, visual.altText ?? visual.name ?? file.name);
    };

    const reordered =
      originalSortOrders !== undefined &&
      visuals.some(
        visual =>
          visual.id &&
          !visual.file &&
          visual.sortOrder !== undefined &&
          originalSortOrders[visual.id] !== undefined &&
          visual.sortOrder !== originalSortOrders[visual.id]
      );

    // Step 2: Process visuals with throttled concurrency to avoid overwhelming the server
    const uploadOperations =
      visuals?.map(
        (visual, index) => () =>
          (async () => {
            // Case 1: New visual with file - upload the image into the media gallery
            if (visual.file && !visual.id) {
              await addToGallery(
                mediaGalleryId,
                visual.file,
                visual.sortOrder ?? index,
                visual.altText ?? visual.name ?? visual.file.name
              );
            }
            // Case 2: Visuals without files (URLs only) are reuploaded - for creating callout templates and applying callout templates
            else if (reuploadVisuals && visual.id && visual.uri && !visual.file) {
              await fetchAndCreateVisual(visual, visual.sortOrder ?? index);
            }
            // Case 3: a kept image of a reordered gallery is re-attached in place at its new position.
            else if (reordered && visual.id && !visual.file) {
              await reorderFile({
                variables: {
                  owner: mediaGalleryId,
                  file: visual.id,
                  displayName: visual.name ?? visual.id,
                  sortOrder: visual.sortOrder ?? index,
                  alt: visual.altText,
                },
              });
            }
          })()
      ) ?? [];

    try {
      // Delete operations are lightweight - run them all in parallel first.
      report(await Promise.allSettled(deleteOperations));

      // Throttle upload operations to avoid overwhelming the server with concurrent streams.
      report(await promiseAllSettledThrottled(uploadOperations, MAX_CONCURRENT_UPLOADS));

      // Re-read the post to update the UI regardless of individual failures, so that successfully
      // processed visuals are reflected in the cache (legacy refetched CalloutDetails).
      await apolloClient.query({
        query: PostDetailDocument,
        variables: { id: mediaGalleryId },
        fetchPolicy: 'network-only',
      });
    } finally {
      setUploading(false);
    }
  };

  return { uploadMediaGalleryVisuals, uploading };
};

export default useUploadMediaGalleryVisuals;
