import { isAppMode } from '@/core/appMode/isAppMode';
import { ConversationThread } from './ConversationThread';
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
  return (
    <ConversationThread
      {...threadProps}
      conversationId={conversationId}
      messagesLoading={!conversation || threadProps.messagesLoading}
      // In the app a link to the platform would replace the page, and the call with it.
      newTabLinks={isAppMode() ? 'externalElseText' : 'all'}
    />
  );
}
