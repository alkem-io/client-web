import { useNativeRoomMediaLimit } from '@/main/userMessaging/matrix/nativeRoomMedia';
import { DEFAULT_ALLOWED_ATTACHMENT_MIME_TYPES } from './validateAttachments';

/** Matrix serves the upload limit and authorizes each actual upload and send. */
export function useConversationStorageConfig(conversationId: string | undefined) {
  const maxFileSize = useNativeRoomMediaLimit(Boolean(conversationId));
  const storageConfig = maxFileSize
    ? {
        allowedMimeTypes: [...DEFAULT_ALLOWED_ATTACHMENT_MIME_TYPES],
        maxFileSize,
        canUpload: true,
      }
    : undefined;

  return { storageConfig };
}
