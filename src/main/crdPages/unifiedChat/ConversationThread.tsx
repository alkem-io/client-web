import { isEqualWith } from 'lodash-es';
import { type ComponentProps, useRef, useState } from 'react';
import { isAppMode } from '@/core/appMode/isAppMode';
import { type ChatThreadHandle, ChatThreadView } from '@/crd/components/chat/ChatThreadView';
import type { ChatMessage } from '@/crd/components/chat/types';
import { useConversationDrafts } from '@/main/userMessaging/ConversationDraftsContext';
import { editDraftOf } from '@/main/userMessaging/matrix/messageEdit';
import { useChatPaste } from './attachments/useChatPaste';
import { type SendEvent, useConversationAttachments } from './attachments/useConversationAttachments';
import { useConversationStorageConfig } from './attachments/useConversationStorageConfig';
import { useVoiceMessage } from './useVoiceMessage';

type Props = Omit<
  ComponentProps<typeof ChatThreadView>,
  | 'ref'
  | 'onSendMessage'
  | 'onReply'
  | 'replyTarget'
  | 'onCancelReply'
  | 'onEdit'
  | 'editTarget'
  | 'onCancelEdit'
  | 'draft'
> & {
  conversationId: string;
  roomId: string | undefined;
  attachmentsAllowed: boolean;
  /** Messages can be replied to. Not while attachments are staged, since an attachment send carries no reply. */
  canReply?: boolean;
  /**
   * `replyToEventId` rides only on a text send; an attachment send, captioned or not, carries no reply.
   * `replacesEventId` makes it an edit, and `alreadyMentioned` names the people the edited message mentions already.
   */
  sendEvent: (
    ...args: [
      ...Parameters<SendEvent>,
      replyToEventId?: string,
      replacesEventId?: string,
      alreadyMentioned?: readonly string[],
    ]
  ) => ReturnType<SendEvent>;
};

/**
 * `next`, with the object of `previous` for every message that did not change, and `previous` itself when none did.
 * An attachment's `onLoadError` is new on every render, and what it does is fixed by the attachment and its message.
 */
const keepUnchanged = (previous: ChatMessage[], next: ChatMessage[]): ChatMessage[] => {
  const byId = new Map(previous.map(message => [message.id, message]));
  const kept = next.map(message => {
    const old = byId.get(message.id);
    return old && isEqualWith(old, message, (_a, _b, key) => (key === 'onLoadError' ? true : undefined))
      ? old
      : message;
  });
  return kept.length === previous.length && kept.every((message, index) => message === previous[index])
    ? previous
    : kept;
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
  // The iOS shell opens every `_blank` link in Safari, whose separate cookie jar would leave
  // a link back to the platform signed out, so in the app those stay in the WebView.
  newTabLinks = isAppMode() ? 'external' : 'all',
  ...view
}: Props) {
  const { getDraft, setDraft, clearDraft } = useConversationDrafts();
  // Every render of the connector maps every message anew; a row renders again only for a message that changed.
  const [messages, setMessages] = useState(view.messages);
  const shown = keepUnchanged(messages, view.messages);
  if (shown !== messages) setMessages(shown);
  const { storageConfig } = useConversationStorageConfig(attachmentsAllowed ? conversationId : undefined);
  const files = useConversationAttachments(
    attachmentsAllowed ? storageConfig : undefined,
    roomId ? { roomID: roomId } : undefined,
    { textWithAttachment: true }
  );
  const voice = useVoiceMessage({
    onRecorded: (file, meta) => {
      void files.sendVoice(file, meta, sendEvent);
    },
    onUnavailable: files.reportMicUnavailable,
  });
  const [replyToEventId, setReplyToEventId] = useState<string>();
  // Counts the reader's own choices of what to reply to, cancelling included.
  const replyChoices = useRef(0);
  const chooseReply = (messageId: string | undefined) => {
    replyChoices.current += 1;
    setReplyToEventId(messageId);
  };
  const replyEnabled = Boolean(canReply) && files.attachments.length === 0;
  // A message that has gone from the thread is no longer replied to.
  const replyTarget = replyEnabled ? shown.find(message => message.id === replyToEventId) : undefined;
  // The edited text is held apart from the conversation draft, which it never overwrites.
  // `initial` is the draft the edit started from, to tell an edit that changes nothing.
  const [editing, setEditing] = useState<{ id: string; text: string; initial: string }>();
  // A message that has gone from the thread is no longer edited.
  const editTarget = editing && shown.find(message => message.id === editing.id);
  // Deleting the message ends the reply or the edit for good: a refused deletion brings back the message only.
  if (replyTarget?.deleted) setReplyToEventId(undefined);
  if (editTarget?.deleted) setEditing(undefined);
  const chooseEdit = (messageId: string) => {
    chooseReply(undefined);
    const message = shown.find(candidate => candidate.id === messageId);
    // The people the message mentions go back into the composer as mentions, so saving keeps them.
    // Only where the composer offers mentions: elsewhere a mention is sent as the text it reads as.
    const content = message?.content ?? '';
    const initial = view.mentionSearch ? editDraftOf(content, message?.formattedBody, message?.mentions) : content;
    setEditing({ id: messageId, text: initial, initial });
  };
  // The composer goes back to the conversation's draft, and the host hears of it as of any change.
  const leaveEdit = () => {
    setEditing(undefined);
    view.onDraftChange?.(getDraft(conversationId) ?? '');
  };

  // The draft, sent on its own or as the caption of a file, and the reply leave the composer together and,
  // when the send is not confirmed, come back together, unless the reader has chosen or cancelled a reply since: that later choice stands.
  // A promise chain rather than `try`/`finally`: React Compiler skips a component that has one.
  const sendWithDraft = (...[text, attachmentUpload, sentReplyId]: Parameters<Props['sendEvent']>) => {
    // A file without a caption leaves the draft alone: the text went with an earlier file, or there was none.
    if (attachmentUpload && !text) return sendEvent(text, attachmentUpload);
    clearDraft(conversationId);
    setReplyToEventId(undefined);
    const choicesAtSend = replyChoices.current;
    const restore = () => {
      setDraft(conversationId, text);
      if (replyChoices.current === choicesAtSend) setReplyToEventId(sentReplyId);
    };
    return sendEvent(text, attachmentUpload, sentReplyId).then(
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
  const isSending = view.isSending || files.isSending;
  const thread = useRef<ChatThreadHandle>(null);
  const takesFiles = files.enabled && !editTarget && !isSending && !view.isAwaitingGuidanceResponse;
  useChatPaste(thread, takesFiles ? files.attachFiles : undefined);

  return (
    <ChatThreadView
      {...view}
      ref={thread}
      messages={shown}
      newTabLinks={newTabLinks}
      isSending={isSending}
      onReply={
        replyEnabled
          ? messageId => {
              if (editing) leaveEdit();
              chooseReply(messageId);
            }
          : undefined
      }
      replyTarget={replyTarget}
      onCancelReply={() => chooseReply(undefined)}
      // Not while recording or sending: an open edit hides the line that says a voice message failed to send.
      onEdit={replyEnabled && voice.startedAt === undefined && !files.isSending ? chooseEdit : undefined}
      editTarget={editTarget}
      onCancelEdit={leaveEdit}
      draft={editTarget ? editing?.text : getDraft(conversationId)}
      // The host hears of the reader's own changes only, never of a draft put back after a send.
      onDraftChange={value => {
        if (editing && editTarget) setEditing({ ...editing, text: value });
        else setDraft(conversationId, value);
        view.onDraftChange?.(value);
      }}
      onSendMessage={text => {
        if (!editTarget) {
          return files.send(
            text,
            (body, attachmentUpload) => sendWithDraft(body, attachmentUpload, replyTarget?.id),
            () => {}
          );
        }
        // An edit ends when the server confirms it; one that changes nothing is not sent.
        if (text.trim() === editing?.initial.trim()) return setEditing(undefined);
        return sendEvent(text, undefined, undefined, editTarget.id, Object.keys(editTarget.mentions ?? {})).then(
          confirmed => {
            // An edit the reader chose while this one was being saved stands.
            if (confirmed) setEditing(current => (current?.id === editTarget.id ? undefined : current));
            return confirmed;
          }
        );
      }}
      attachmentsEnabled={files.enabled}
      attachments={files.attachments}
      onAttachFiles={files.attachFiles}
      onRemoveAttachment={files.removeAttachment}
      attachmentError={files.error}
      acceptMimeTypes={files.accept}
      onStartVoiceMessage={
        voice.supported
          ? () => {
              files.clearError();
              void voice.start();
            }
          : undefined
      }
      voiceRecording={
        voice.startedAt === undefined
          ? undefined
          : { startedAt: voice.startedAt, isSending: voice.isSending, onCancel: voice.cancel, onSend: voice.finish }
      }
    />
  );
}
