import { useResetGuidanceConversationMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useConversationView } from '@/main/userMessaging/useConversationView';
import type { UnifiedConversation } from './dataMapper';

export const useUnifiedConversationView = (
  conversation: UnifiedConversation | null,
  readUpToEventId: string | null,
  onLeaveConversation?: () => void
) => {
  const base = useConversationView(conversation, readUpToEventId, onLeaveConversation);
  const [resetConversation] = useResetGuidanceConversationMutation();

  // The messages stay: the assistant's restart notice arrives through sync like any message.
  const clearGuidance = async (id: string) => {
    await resetConversation({ variables: { id } });
  };

  return { ...base, clearGuidance };
};
