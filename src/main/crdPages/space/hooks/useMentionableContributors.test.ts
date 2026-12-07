import { act, renderHook } from '@testing-library/react';
import type { MatrixClient } from 'matrix-js-sdk';
import { expect, it, vi } from 'vitest';
import { readDraftMentions } from '@/crd/components/comment/mentionMarkup';
import { clearMessagingDrafts, readMessagingDrafts, writeMessagingDrafts } from '@/main/userMessaging/messagingDrafts';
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
  });
  expect(result.current.mentionedUsers(`[@Guest](${target}) and [@Guest](${target})`)).toEqual([`@${id}:matrix.test`]);
});

it('keeps a picked mention’s Matrix identity when the thread is left and reopened before sending', async () => {
  const room = 'group-room';
  const client = { getUserId: () => '@viewer:matrix.test' } as MatrixClient;
  query.mockResolvedValue({
    data: {
      mentionCandidates: {
        edges: [
          {
            node: {
              id: '0b6f5a1e-2c3d-4e5f-8a9b-0c1d2e3f4a5b',
              actorType: 'user',
              url: '/user/ann',
              about: { displayName: 'Ann' },
            },
          },
        ],
      },
    },
  });
  const { result, rerender } = renderHook(({ current }) => useMentionableContributors(current, client), {
    initialProps: { current: room as string | undefined },
  });
  await act(async () => {
    await result.current.searchMentions('An');
  });

  rerender({ current: undefined });
  rerender({ current: room });

  expect(result.current.mentionedUsers('[@Ann](/user/ann) hi')).toEqual([
    '@0b6f5a1e-2c3d-4e5f-8a9b-0c1d2e3f4a5b:matrix.test',
  ]);
});

it('drops a reply from before the user left, even after reopening that room', async () => {
  const client = { getUserId: () => '@viewer:matrix.test' } as MatrixClient;
  let reply: (value: unknown) => void = () => {};
  query.mockReturnValue(new Promise(resolve => (reply = resolve)));
  const { result, rerender } = renderHook(({ current }) => useMentionableContributors(current, client), {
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
  expect(result.current.mentionedUsers('[@Bo](/user/bo)')).toEqual([]);
});

it('preserves a group draft mention across a reload without rerunning the candidate lookup', async () => {
  const actor = '0b6f5a1e-2c3d-4e5f-8a9b-0c1d2e3f4a5b';
  const client = { getUserId: () => '@viewer:matrix.test' } as MatrixClient;
  query.mockResolvedValue({
    data: { mentionCandidates: { edges: [{ node: { id: actor, url: '/user/ann', about: { displayName: 'Ann' } } }] } },
  });
  const { result, unmount } = renderHook(() => useMentionableContributors('group', client, true));
  try {
    await act(async () => {
      const [ann] = await result.current.searchMentions('An');
      writeMessagingDrafts({ viewer: { group: `hi [@${ann.displayName}](${ann.id})` } });
    });
    unmount();
    expect(readDraftMentions(readMessagingDrafts().viewer.group)).toEqual({
      body: 'hi [@Ann](/user/ann)',
      actors: [actor],
    });
  } finally {
    clearMessagingDrafts();
  }
});
