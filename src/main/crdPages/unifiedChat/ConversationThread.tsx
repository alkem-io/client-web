import { type ComponentProps, useRef, useState } from 'react';
import { isAppMode } from '@/core/appMode/isAppMode';
import { ChatThreadView } from '@/crd/components/chat/ChatThreadView';
import { useConversationDrafts } from '@/main/userMessaging/ConversationDraftsContext';
import { type SendEvent, useConversationAttachments } from './attachments/useConversationAttachments';
import { useConversationStorageConfig } from './attachments/useConversationStorageConfig';

type Props = Omit<
  ComponentProps<typeof ChatThreadView>,
  'onSendMessage' | 'onReply' | 'replyTarget' | 'onCancelReply' | 'draft' | 'onDraftChange'
> & {
  conversationId: string;
  roomId: string | undefined;
  attachmentsAllowed: boolean;
  /** Messages can be replied to. Not while attachments are staged, since an attachment send carries no reply. */
  canReply?: boolean;
  /** `replyToEventId` rides only on a text send; an attachment send carries no reply. */
  sendEvent: (...args: [...Parameters<SendEvent>, replyToEventId?: string]) => ReturnType<SendEvent>;
};

/**
 * The connector keys this component by conversation, giving each draft and reply its own lifetime.
 * The draft is read here and not in the connector: it changes on every keystroke, and whatever reads it
 * renders again, which for the connector means rebuilding every message of the thread.
 */
export function ConversationThread({
  conversationId,
  roomId,
  attachmentsAllowed,
  canReply,
  sendEvent,
  ...view
}: Props) {
  const { getDraft, setDraft, clearDraft } = useConversationDrafts();
  const { storageConfig } = useConversationStorageConfig(attachmentsAllowed ? conversationId : undefined);
  const files = useConversationAttachments(
    attachmentsAllowed ? storageConfig : undefined,
    roomId ? { roomID: roomId } : undefined
  );
  const [replyToEventId, setReplyToEventId] = useState<string>();
  // Counts the reader's own choices of what to reply to, cancelling included.
  const replyChoices = useRef(0);
  const chooseReply = (messageId: string | undefined) => {
    replyChoices.current += 1;
    setReplyToEventId(messageId);
  };
  const replyEnabled = Boolean(canReply) && files.attachments.length === 0;
  // A message that has gone from the thread is no longer replied to.
  const replyTarget = replyEnabled ? view.messages.find(message => message.id === replyToEventId) : undefined;

  // The draft and the reply leave the composer together and, when the send is not confirmed, come back
  // together, unless the reader has chosen or cancelled a reply since: that later choice stands.
  // A promise chain rather than `try`/`finally`: React Compiler skips a component that has one.
  const sendWithDraft = (...[text, attachmentUpload, sentReplyId]: Parameters<Props['sendEvent']>) => {
    if (attachmentUpload) return sendEvent(text, attachmentUpload);
    clearDraft(conversationId);
    setReplyToEventId(undefined);
    const choicesAtSend = replyChoices.current;
    const restore = () => {
      setDraft(conversationId, text);
      if (replyChoices.current === choicesAtSend) setReplyToEventId(sentReplyId);
    };
    return sendEvent(text, undefined, sentReplyId).then(
      confirmed => {
        if (!confirmed) restore();
        return confirmed;
      },
      error => {
        restore();
        throw error;
      }
    );
  };
  return (
    <ChatThreadView
      {...view}
      // The iOS shell opens every `_blank` link in Safari, whose separate cookie jar would leave
      // a link back to the platform signed out, so in the app those stay in the WebView.
      newTabLinks={isAppMode() ? 'external' : 'all'}
      isSending={view.isSending || files.isSending}
      onReply={replyEnabled ? chooseReply : undefined}
      replyTarget={replyTarget}
      onCancelReply={() => chooseReply(undefined)}
      draft={getDraft(conversationId)}
      onDraftChange={value => setDraft(conversationId, value)}
      onSendMessage={text =>
        files.send(
          text,
          (body, attachmentUpload) => sendWithDraft(body, attachmentUpload, replyTarget?.id),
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
