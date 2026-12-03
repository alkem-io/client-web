import { act, renderHook } from '@testing-library/react';
import type { MatrixClient } from 'matrix-js-sdk';
import { expect, it, vi } from 'vitest';
import { useMentionableContributors } from './useMentionableContributors';

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useRoomMentionCandidatesLazyQuery: () => [query],
}));

it('queries the actual room and keeps the selected guest’s Matrix identity with the markup', async () => {
  const room = 'fc59014e-a146-4205-be36-16ff334c9a50';
  const id = 'a89c4e3e-f00a-4da9-be8a-aab15735bfbe';
  const client = { getUserId: () => '@viewer:matrix.test' } as MatrixClient;
  query.mockResolvedValue({
    data: {
      mentionCandidates: {
        edges: [{ node: { id, actorType: 'guest', url: null, about: { displayName: 'Guest' } } }],
      },
    },
  });
  const { result } = renderHook(() => useMentionableContributors(room, client));
  const target = `https://matrix.to/#/${encodeURIComponent(`@${id}:matrix.test`)}`;
  await act(async () => {
    await expect(result.current.searchMentions('Gu')).resolves.toMatchObject([{ id: target, displayName: 'Guest' }]);
  });

  expect(query).toHaveBeenCalledExactlyOnceWith({
    variables: { room, prefix: 'Gu', first: 30 },
    fetchPolicy: 'network-only',
  });
  expect(result.current.mentionedUsers(`[@Guest](${target}) and [@Guest](${target})`)).toEqual([`@${id}:matrix.test`]);
});
