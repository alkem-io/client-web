import { useResetGuidanceConversationMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { nativeMatrixId } from '@/main/userMessaging/matrix/matrixRooms';
import { useConversationView } from '@/main/userMessaging/useConversationView';
import type { UnifiedConversation } from './dataMapper';

export const useUnifiedConversationView = (
  conversation: UnifiedConversation | null,
  readUpToEventId: string | null,
  onLeaveConversation?: () => void
) => {
  const base = useConversationView(conversation, readUpToEventId, onLeaveConversation);
  const client = useMatrixClient();
  const [resetConversation] = useResetGuidanceConversationMutation();

  const clearGuidance = async (id: string) => {
    await resetConversation({ variables: { id } });
    const matrixRoomId = client && nativeMatrixId(id, '!', client);
    if (client && matrixRoomId) client.getRoom(matrixRoomId)?.resetLiveTimeline();
  };

  return { ...base, clearGuidance };
};
