import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useMentionableContributors } from './useMentionableContributors';

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useRoomMentionCandidatesLazyQuery: () => [query],
}));

it('queries the actual room and suggests each actor by its id', async () => {
  const room = 'fc59014e-a146-4205-be36-16ff334c9a50';
  const id = 'a89c4e3e-f00a-4da9-be8a-aab15735bfbe';
  query.mockResolvedValue({
    data: {
      mentionCandidates: {
        edges: [{ node: { id, actorType: 'guest', url: '/user/guest', about: { displayName: 'Guest' } } }],
      },
    },
  });
  const { result } = renderHook(() => useMentionableContributors(room));
  await act(async () => {
    await expect(result.current.searchMentions('Gu')).resolves.toMatchObject([{ id, displayName: 'Guest' }]);
  });

  expect(query).toHaveBeenCalledExactlyOnceWith({
    variables: { room, prefix: 'Gu', first: 30 },
  });
});

it('drops a reply from before the user left, even after reopening that room', async () => {
  let reply: (value: unknown) => void = () => {};
  query.mockReturnValue(new Promise(resolve => (reply = resolve)));
  const { result, rerender } = renderHook(({ current }) => useMentionableContributors(current), {
    initialProps: { current: 'room-a' as string | undefined },
  });
  let suggestions: Promise<unknown> = Promise.resolve();
  await act(async () => {
    suggestions = result.current.searchMentions('Bo');
    await new Promise(resolve => setTimeout(resolve, 350));
  });

  rerender({ current: 'room-b' });
  rerender({ current: 'room-a' });
  await act(async () => {
    reply({
      data: {
        mentionCandidates: {
          edges: [
            {
              node: {
                id: '1c7a6b2f-3d4e-4f60-9bac-1d2e3f4a5b6c',
                actorType: 'user',
                url: '/user/bo',
                about: { displayName: 'Bo' },
              },
            },
          ],
        },
      },
    });
    await expect(suggestions).resolves.toEqual([]);
  });
});
