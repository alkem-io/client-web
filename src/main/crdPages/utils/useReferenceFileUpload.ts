import { useTranslation } from 'react-i18next';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { FileUploadRejection, type RowFileUpload } from '@/crd/lib/fileSelection';
import type { StorageConfig } from '@/domain/storage/StorageBucket/useStorageConfig';
import { useNativeReferenceFileUpload } from './useNativeReferenceFileUpload';

type UseReferenceFileUploadResult = {
  /** Upload callback to pass into a CRD form (`ReferencesEditor.onFileUpload`).
   *  Returns the resolved URL on success, or `null` on failure / no-config. With
   *  `{ silent: true }` it notifies nothing and rejects with a `FileUploadRejection`. */
  onFileUpload: RowFileUpload | undefined;
  /** File-picker `accept` attribute derived from the bucket's allowed mime types. */
  accept: string | undefined;
  /** Whether the current user is allowed to upload to this bucket. */
  canUpload: boolean;
  /** Whether any upload started through this hook has not settled yet. */
  uploading: boolean;
};

/**
 * Wires a CRD reference editor to the storage of its location: the file is an attachment of the storage's owner
 * (`useNativeReferenceFileUpload`). Exposes only a plain `Promise<string | null>` callback so the presentational layer
 * (`src/crd/forms/references/ReferencesEditor`) stays free of Apollo / domain imports.
 */
export function useReferenceFileUpload(storageConfig: StorageConfig | undefined): UseReferenceFileUploadResult {
  const { t } = useTranslation();
  const handleError = useApolloErrorHandler();
  const serverErrorMessage = useServerErrorMessage();
  const native = useNativeReferenceFileUpload(storageConfig?.nativeOwner, storageConfig);

  // A refused storage read keeps the paperclip: its use shows that refusal (the server's answer) and sends no upload,
  // since there is no bucket to send it to. A silent use (one file of a multi-file selection) rejects with it instead.
  const unavailable = storageConfig?.unavailable;
  if (!unavailable) return native;
  const onFileUpload: RowFileUpload = async (_file, options) => {
    if (options?.silent) {
      throw new FileUploadRejection({
        kind: 'unavailable',
        message: serverErrorMessage(unavailable, t(NOT_AVAILABLE_YET_KEY)),
      });
    }
    handleError(unavailable);
    return null;
  };
  return { ...native, onFileUpload };
}
