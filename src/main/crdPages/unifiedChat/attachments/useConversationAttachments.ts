import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMatrixClient } from '@/core/matrix/activeClient';
import type { ComposerAttachment, MessageAttachment } from '@/crd/components/comment/types';
import type { StorageConfig } from '@/domain/storage/StorageBucket/useStorageConfig';
import { MIME_TO_EXT } from '@/main/crdPages/utils/mimeToExt';
import { type UploadedRoomAttachment, uploadNativeRoomMedia } from '@/main/userMessaging/matrix/nativeRoomMedia';
import {
  type AttachmentRejection,
  DEFAULT_ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENT_SIZE_BYTES,
  MAX_ATTACHMENTS_PER_MESSAGE,
  validateAttachments,
} from './validateAttachments';

type UploadLifetime = { disposed: boolean; busy: boolean; contextKey: string; upload?: AbortController };

type Voice = NonNullable<MessageAttachment['voice']>;
type SelectedFile = ComposerAttachment & { file: File; voice?: Voice; uploadedAttachment?: UploadedRoomAttachment };
export type AttachmentContext = { roomID: string; threadID?: string };
export type SendEvent = (text: string, attachmentUpload?: UploadedRoomAttachment) => Promise<boolean | undefined>;
/**
 * Optional per-composer behaviour. Omitting both keeps the chat defaults: up to
 * MAX_ATTACHMENTS_PER_MESSAGE files, and the text is sent as its own message
 * before the files.
 * - maxAttachments: how many files one send may carry.
 * - textWithAttachment: when a file is staged, the text is sent together with
 *   the first file in one message (as its caption) instead of on its own. Nothing
 *   is posted until that file is uploaded, so a failed upload never loses the text.
 */
export type AttachmentOptions = {
  maxAttachments?: number;
  textWithAttachment?: boolean;
};

const selectedFile = (file: File, voice?: Voice): SelectedFile => ({
  id: crypto.randomUUID(),
  name: file.name,
  mimeType: file.type,
  status: 'ready',
  file,
  voice,
});

/** Owned by one keyed composer instance. Selection is local; Send uploads each file. */
export function useConversationAttachments(
  storageConfig: Pick<StorageConfig, 'allowedMimeTypes' | 'maxFileSize' | 'canUpload'> | undefined,
  context: AttachmentContext | undefined,
  options: AttachmentOptions = {}
) {
  const { t } = useTranslation('crd-space');
  const client = useMatrixClient();
  const [draft, setDraft] = useState<{ items: SelectedFile[]; error?: string }>({ items: [] });
  const [isSending, setIsSending] = useState(false);
  const contextKey = JSON.stringify([context?.roomID, context?.threadID ?? null]);
  const lifetime = useRef<UploadLifetime>({ disposed: false, busy: false, contextKey });
  useLayoutEffect(() => {
    const previous = lifetime.current;
    const current: UploadLifetime = { disposed: false, busy: false, contextKey };
    lifetime.current = current;
    if (previous.contextKey !== contextKey) {
      setDraft({ items: [] });
      setIsSending(false);
    }
    return () => {
      current.disposed = true;
      current.upload?.abort();
    };
  }, [contextKey]);

  const maxAttachments = options.maxAttachments ?? MAX_ATTACHMENTS_PER_MESSAGE;
  const enabled = Boolean(client && storageConfig?.canUpload && context?.roomID);
  const allowedMimeTypes = storageConfig?.allowedMimeTypes ?? DEFAULT_ALLOWED_ATTACHMENT_MIME_TYPES;
  const accept = storageConfig
    ? allowedMimeTypes.flatMap(mime => (MIME_TO_EXT[mime] ? [mime, MIME_TO_EXT[mime]] : [mime])).join(',')
    : undefined;

  const describeRejection = (rejection: AttachmentRejection) => {
    switch (rejection.reason) {
      case 'tooMany':
        return t('comments.attachments.errorTooMany', { count: maxAttachments });
      case 'tooLarge':
        return t('comments.attachments.errorTooLarge', {
          name: rejection.fileName,
          max: Math.floor((storageConfig?.maxFileSize || MAX_ATTACHMENT_SIZE_BYTES) / (1024 * 1024)),
        });
      default:
        return t('comments.attachments.errorUnsupportedType', { name: rejection.fileName });
    }
  };

  const attachFiles = (files: File[]) => {
    if (!enabled || lifetime.current.busy || lifetime.current.disposed) return;
    const selected = files.map(file => selectedFile(file));
    setDraft(previous => {
      const { accepted, rejected } = validateAttachments(files, {
        existingCount: previous.items.length,
        allowedMimeTypes,
        maxFileSizeBytes: storageConfig?.maxFileSize || undefined,
        maxAttachments,
      });
      return {
        items: [...previous.items, ...selected.filter(item => accepted.includes(item.file))],
        error: rejected.length ? describeRejection(rejected[0]) : undefined,
      };
    });
  };

  const removeAttachment = (id: string) => {
    if (lifetime.current.busy || lifetime.current.disposed) return;
    setDraft(previous => ({ items: previous.items.filter(item => item.id !== id) }));
  };

  const send = async (
    text: string,
    sendEvent: SendEvent,
    textSent: () => void,
    items: SelectedFile[] = draft.items
  ): Promise<boolean> => {
    const current = lifetime.current;
    if (current.busy || current.disposed || (items.length > 0 && !enabled)) return false;
    current.busy = true;
    setIsSending(true);
    setDraft(previous => ({ ...previous, error: undefined }));
    let activeFile: SelectedFile | undefined;
    let uploading = false;
    // The text still to be sent with the next file; empty unless textWithAttachment.
    let caption = options.textWithAttachment && items.length > 0 && text.trim() ? text : '';
    try {
      if (text.trim() && !caption) {
        if (!(await sendEvent(text))) throw new Error('send unconfirmed');
        textSent();
        if (current.disposed) return false;
      }
      for (const item of items) {
        if (current.disposed) return false;
        activeFile = item;
        let uploadedAttachment = item.uploadedAttachment;
        if (!uploadedAttachment) {
          if (!client || !context) return false;
          uploading = true;
          setDraft(previous => ({
            ...previous,
            items: previous.items.map(value => (value.id === item.id ? { ...value, status: 'uploading' } : value)),
          }));
          const controller = new AbortController();
          current.upload = controller;
          let reference: string;
          try {
            reference = await uploadNativeRoomMedia(client, item.file, controller.signal);
          } finally {
            current.upload = undefined;
          }
          if (current.disposed) return false;
          uploadedAttachment = {
            externalReference: reference,
            displayName: item.file.name,
            mimeType: item.file.type,
            voice: item.voice,
          };
          uploading = false;
          setDraft(previous => ({
            ...previous,
            items: previous.items.map(value =>
              value.id === item.id ? { ...value, status: 'ready', uploadedAttachment } : value
            ),
          }));
        }
        if (!(await sendEvent(caption, uploadedAttachment))) throw new Error('send unconfirmed');
        if (caption) {
          caption = '';
          textSent();
        }
        if (current.disposed) return false;
        setDraft(previous => ({ ...previous, items: previous.items.filter(value => value.id !== item.id) }));
      }
      return true;
    } catch {
      const uploadFailed = activeFile?.voice
        ? 'comments.attachments.voiceUploadFailed'
        : 'comments.attachments.uploadFailed';
      if (!current.disposed)
        setDraft(previous => ({
          items: previous.items.map(value => (value.id === activeFile?.id ? { ...value, status: 'error' } : value)),
          error: t(uploading ? uploadFailed : 'comments.attachments.sendUnconfirmed'),
        }));
      return false;
    } finally {
      current.busy = false;
      if (!current.disposed) setIsSending(false);
    }
  };

  /** Sends a recording on its own. It is never staged, so a failed one is dropped. */
  const sendVoice = async (file: File, voice: Voice, sendEvent: SendEvent): Promise<boolean> => {
    if (enabled && lifetime.current.busy && !lifetime.current.disposed) {
      setDraft(previous => ({ ...previous, error: t('comments.attachments.voiceUploadFailed') }));
      return false;
    }
    return send('', sendEvent, () => {}, [selectedFile(file, voice)]);
  };

  const reportMicUnavailable = () =>
    setDraft(previous => ({ ...previous, error: t('comments.attachments.micUnavailable') }));
  const clearError = () => setDraft(previous => ({ ...previous, error: undefined }));

  return {
    enabled,
    attachments: draft.items,
    error: draft.error,
    accept,
    isSending,
    attachFiles,
    removeAttachment,
    send,
    sendVoice,
    reportMicUnavailable,
    clearError,
  };
}
