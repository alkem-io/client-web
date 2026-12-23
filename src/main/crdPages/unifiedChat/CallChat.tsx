import { ConversationThread } from './ConversationThread';
import { useConversationThread } from './useConversationThread';
import { useUnifiedConversations } from './useUnifiedConversations';

/** The conversation of the call open in this tab, as the chat panel shows it. Mounted only while it is in view. */
export default function CallChat({ conversationId }: { conversationId: string }) {
  const { conversations } = useUnifiedConversations();
  const conversation = conversations.find(item => item.id === conversationId) ?? null;
  const { threadProps } = useConversationThread(conversationId, conversation, true);
  return (
    <ConversationThread
      {...threadProps}
      conversationId={conversationId}
      messagesLoading={!conversation || threadProps.messagesLoading}
    />
  );
}
