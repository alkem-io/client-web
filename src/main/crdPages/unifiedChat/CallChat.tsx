import { isAppMode } from '@/core/appMode/isAppMode';
import { CallChatHeader } from '@/crd/components/call/CallChatHeader';
import { ConversationAvatar } from '@/crd/components/chat/ConversationAvatar';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { ConversationThread } from './ConversationThread';
import { mapConversationToListItem } from './dataMapper';
import { useConversationThread } from './useConversationThread';
import { useUnifiedConversations } from './useUnifiedConversations';

type CallChatProps = {
  conversationId: string;
  /** The chat is showing. It stays mounted while hidden, and then marks nothing read. */
  inView: boolean;
};

/** The conversation of the call open in this tab, as the chat panel shows it. */
export default function CallChat({ conversationId, inView }: CallChatProps) {
  const { conversations } = useUnifiedConversations();
  const conversation = conversations.find(item => item.id === conversationId) ?? null;
  const { threadProps } = useConversationThread(conversationId, conversation, inView);
  const { userModel } = useCurrentUserContext();
  // The same identity as the conversation's row in the chat list; no timestamp is shown here.
  const identity =
    conversation &&
    mapConversationToListItem(conversation, { currentUserId: userModel?.id, formatTimestamp: () => '' });
  return (
    <>
      {identity && (
        <CallChatHeader
          title={identity.displayName}
          avatar={
            <ConversationAvatar
              size="sm"
              displayName={identity.displayName}
              avatarUrl={identity.avatarUrl}
              isGroup={identity.isGroup}
              isGuidance={identity.isGuidance}
              memberAvatars={identity.memberAvatars}
            />
          }
        />
      )}
      <ConversationThread
        {...threadProps}
        conversationId={conversationId}
        messagesLoading={!conversation || threadProps.messagesLoading}
        // In the app a link to the platform would replace the page, and the call with it.
        newTabLinks={isAppMode() ? 'externalElseText' : 'all'}
      />
    </>
  );
}
