import { renderHook } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { useUnifiedConversationView } from '@/main/crdPages/unifiedChat/useUnifiedConversationView';

const id = '11111111-1111-4111-8111-111111111111';
const reset = vi.fn();

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({ useResetGuidanceConversationMutation: () => [reset] }));
vi.mock('@/main/userMessaging/useConversationView', () => ({ useConversationView: () => ({}) }));

beforeEach(() => vi.clearAllMocks());

test('restarts the conversation on the server and resolves once it is accepted', async () => {
  let accept: (() => void) | undefined;
  reset.mockImplementationOnce(
    () =>
      new Promise<void>(resolve => {
        accept = resolve;
      })
  );
  const { result } = renderHook(() => useUnifiedConversationView(null, null));
  let settled = false;
  const pending = result.current.clearGuidance(id).then(() => {
    settled = true;
  });
  expect(reset).toHaveBeenCalledExactlyOnceWith({ variables: { id } });
  await Promise.resolve();
  expect(settled).toBe(false);
  accept?.();
  await pending;
  expect(settled).toBe(true);
});

test('passes on a refused restart', async () => {
  reset.mockRejectedValueOnce(new Error('Forbidden'));
  const { result } = renderHook(() => useUnifiedConversationView(null, null));
  await expect(result.current.clearGuidance(id)).rejects.toThrow('Forbidden');
});
