import type { ComponentProps } from 'react';
import type { RoomMessageAttachmentInput } from '@/core/apollo/generated/graphql-schema';
import { isAppMode } from '@/core/appMode/isAppMode';
import { ChatThreadView } from '@/crd/components/chat/ChatThreadView';
import { useConversationAttachments } from './attachments/useConversationAttachments';
import { useConversationStorageConfig } from './attachments/useConversationStorageConfig';

type Props = Omit<ComponentProps<typeof ChatThreadView>, 'onSendMessage'> & {
  conversationId: string;
  roomId: string | undefined;
  attachmentsAllowed: boolean;
  /** `replyToId` rides only on a text send; an attachment send carries no reply. */
  sendEvent: (
    text: string,
    attachmentUpload?: RoomMessageAttachmentInput,
    replyToId?: string
  ) => Promise<boolean | undefined>;
  onClearDraft: () => void;
  onRestoreDraft: (text: string) => void;
};

/** The connector keys this component by conversation, giving each draft its own lifetime. */
export function ConversationThread({
  conversationId,
  roomId,
  attachmentsAllowed,
  sendEvent,
  onClearDraft,
  onRestoreDraft,
  ...view
}: Props) {
  const { storageConfig } = useConversationStorageConfig(conversationId);
  const files = useConversationAttachments(
    attachmentsAllowed ? storageConfig : undefined,
    roomId ? { roomID: roomId } : undefined
  );
  const sendWithDraft = async (text: string, attachmentUpload?: RoomMessageAttachmentInput, replyToId?: string) => {
    if (attachmentUpload) return sendEvent(text, attachmentUpload);
    onClearDraft();
    let confirmed: boolean | undefined;
    try {
      confirmed = await sendEvent(text, undefined, replyToId);
      return confirmed;
    } finally {
      if (!confirmed) onRestoreDraft(text);
    }
  };
  return (
    <ChatThreadView
      {...view}
      // The iOS shell opens every `_blank` link in Safari, whose separate cookie jar would leave
      // a link back to the platform signed out, so in the app those stay in the WebView.
      newTabLinks={isAppMode() ? 'external' : 'all'}
      isSending={view.isSending || files.isSending}
      onSendMessage={(text, replyToId) =>
        files.send(
          text,
          (body, attachmentUpload) => sendWithDraft(body, attachmentUpload, replyToId),
          () => {}
        )
      }
      attachmentsEnabled={files.enabled}
      attachments={files.attachments}
      onAttachFiles={files.attachFiles}
      onRemoveAttachment={files.removeAttachment}
      attachmentError={files.error}
      acceptMimeTypes={files.accept}
    />
  );
}
