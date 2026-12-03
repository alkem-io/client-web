import { useTranslation } from 'react-i18next';
import { validate as isFileId } from 'uuid';
import { useAttachInlineImageMutation, useRequestVisualUploadMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { useConfig } from '@/domain/platform/config/useConfig';
import { uploadNativeFileId } from '@/main/crdPages/utils/uploadNativeFile';

/**
 * The markdown editors of an existing entity: an inline image is uploaded through the file contract (022 FR-001/
 * FR-002; files.md:32, :166) — requestUpload on the owner, then PUT to the token's URL — and is
 * returned as a file ID or its deterministic `/api/files/<id>` URL (files.md:707). The PUT references it from the owner
 * via the inline grant (S28-UPLOAD-TICKET-GRANT). A refused upload rejects with the server's reason, any other failure
 * with the upload-error text, which the editor shows (legacy 16f797efe useMarkdownEditorIntegration).
 */
export const useNativeMarkdownUpload = (ownerId: string | undefined) => {
  const { t } = useTranslation();
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  const { integration: { iframeAllowedUrls = [] } = {} } = useConfig();
  const [requestUpload] = useRequestVisualUploadMutation();
  const [attachInlineImage] = useAttachInlineImageMutation();

  const fail = (): never => {
    throw new Error(t('components.file-upload.file-upload-error'));
  };

  const uploadImage = async (file: File, signal?: AbortSignal): Promise<string> => {
    if (!ownerId) return fail();
    return uploadNativeFileId(requestUpload, { owner: ownerId, destination: 'inline' }, file, signal).catch(
      (error: unknown) => {
        throw new Error(serverErrorMessage(error, t('components.file-upload.file-upload-error')));
      }
    );
  };

  const attachImageSource = (source: string): Promise<string> | undefined => {
    const url = URL.canParse(source, window.location.origin) ? new URL(source, window.location.origin) : undefined;
    const file = isFileId(source)
      ? source
      : url?.origin === window.location.origin
        ? url.pathname.match(/^\/api\/(?:files|private\/rest\/storage\/document)\/([^/]+)$/)?.[1]
        : undefined;
    if (!file || !isFileId(file)) return undefined;
    if (!ownerId) return Promise.reject(new Error(t('components.file-upload.file-upload-error')));
    return attachInlineImage({ variables: { owner: ownerId, file } })
      .catch(fail)
      .then(({ data }) => data?.attachInlineImage ?? fail());
  };

  const onImageUpload = async (file: File) => `/api/files/${await uploadImage(file)}`;
  const onError = (message: string) => notify(message, 'error');

  return { onImageUpload, uploadImage, attachImageSource, iframeAllowedUrls, onError };
};
