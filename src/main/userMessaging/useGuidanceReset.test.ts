import { renderHook } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { useUnifiedConversationView } from '@/main/crdPages/unifiedChat/useUnifiedConversationView';

const id = '11111111-1111-4111-8111-111111111111';
const resetLiveTimeline = vi.fn();
const reset = vi.fn();
const client = {
  getUserId: () => '@22222222-2222-4222-8222-222222222222:hs.example',
  getRoom: vi.fn(() => ({ resetLiveTimeline })),
};

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({ useResetGuidanceConversationMutation: () => [reset] }));
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => client }));
vi.mock('@/main/userMessaging/useConversationView', () => ({ useConversationView: () => ({}) }));

beforeEach(() => vi.clearAllMocks());

test('clears the Matrix timeline for the same room only after the accepted reset', async () => {
  let accept: (() => void) | undefined;
  reset.mockImplementationOnce(
    () =>
      new Promise<void>(resolve => {
        accept = resolve;
      })
  );
  const { result } = renderHook(() => useUnifiedConversationView(null, null));
  const pending = result.current.clearGuidance(id);
  expect(reset).toHaveBeenCalledExactlyOnceWith({ variables: { id } });
  expect(resetLiveTimeline).not.toHaveBeenCalled();
  accept?.();
  await pending;
  expect(client.getRoom).toHaveBeenCalledExactlyOnceWith(`!${id}:hs.example`);
  expect(resetLiveTimeline).toHaveBeenCalledTimes(1);
});

test('keeps the existing timeline visible when Core refuses to reset', async () => {
  reset.mockRejectedValueOnce(new Error('Forbidden'));
  const { result } = renderHook(() => useUnifiedConversationView(null, null));
  await expect(result.current.clearGuidance(id)).rejects.toThrow('Forbidden');
  expect(resetLiveTimeline).not.toHaveBeenCalled();
});
