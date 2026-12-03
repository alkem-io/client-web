import { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRequestVisualUploadMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { FileUploadRejection, type RowFileUpload } from '@/crd/lib/fileSelection';
import { MIME_TO_EXT } from './mimeToExt';
import { uploadNativeFileId } from './uploadNativeFile';

const BYTES_IN_MB = 1024 ** 2;

/** The limits a reference file is checked against before it is sent (Space.storage, or Config.storage for an actor). */
export type NativeUploadLimits = {
  maxFileSize: number;
  allowedMimeTypes: ReadonlyArray<string>;
  canUpload: boolean;
};

/**
 * Wires a CRD reference editor to the native file contract (files.graphql): requestUpload on the owner with the
 * attachment destination (CREATE_AND_ATTACH; legacy's plain bucket upload, FILE_UPLOAD), then the PUT to the token's
 * URL, which publishes the file in the owner's bucket and attaches it. The row's URL is the file's
 * `/api/files/<id>`. A silent upload (one file of a multi-file selection) rejects with its reason for the editor to
 * report once; a refusal otherwise shows the server's reason.
 */
export function useNativeReferenceFileUpload(owner: string | undefined, limits: NativeUploadLimits | undefined) {
  const { t } = useTranslation();
  const notify = useNotification();
  const handleError = useApolloErrorHandler();
  const [requestUpload] = useRequestVisualUploadMutation();
  const [unsettled, setUnsettled] = useState(0);

  const canUpload = Boolean(owner && limits?.canUpload);
  const accept = limits
    ? limits.allowedMimeTypes
        .map(mime => MIME_TO_EXT[mime])
        .filter(Boolean)
        .join(',') || undefined
    : undefined;

  const onFileUpload: RowFileUpload | undefined =
    canUpload && owner && limits
      ? async (file, options) => {
          const silent = Boolean(options?.silent);
          if (silent && limits.allowedMimeTypes.length > 0 && !limits.allowedMimeTypes.includes(file.type)) {
            throw new FileUploadRejection({ kind: 'type' });
          }
          if (limits.maxFileSize && file.size > limits.maxFileSize) {
            if (silent) throw new FileUploadRejection({ kind: 'size', maxBytes: limits.maxFileSize });
            notify(t('components.file-upload.file-size-error', { limit: limits.maxFileSize / BYTES_IN_MB }), 'error');
            return null;
          }
          setUnsettled(count => count + 1);
          try {
            const id = await uploadNativeFileId(requestUpload, { owner, destination: 'attachment' }, file);
            if (!silent) notify(t('components.file-upload.file-upload-success'), 'success');
            return `/api/files/${id}`;
          } catch (error) {
            if (silent) throw new FileUploadRejection({ kind: 'failed' });
            // One message with the server's reason; the native client has no global error link (#10654).
            if (error instanceof ApolloError) handleError(error);
            else notify(t('components.file-upload.file-upload-error'), 'error');
            return null;
          } finally {
            setUnsettled(count => count - 1);
          }
        }
      : undefined;

  return { onFileUpload, accept, canUpload, uploading: unsettled > 0 };
}
