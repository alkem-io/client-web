import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ActorType } from '@/core/apollo/generated/graphql-schema';
import { useMentionableContributors } from './useMentionableContributors';

const contributor = (id: string, type: ActorType, url: string) => ({
  id,
  type,
  profile: { url, displayName: id, location: undefined, avatar: undefined },
});
const spaceQuery = vi.fn(async () => ({
  data: {
    lookup: {
      space: {
        mentionableContributors: [
          contributor('user-1', ActorType.User, 'https://x/user/ann'),
          contributor('org-1', ActorType.Organization, 'https://x/organization/acme'),
        ],
      },
    },
  },
}));

vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useMentionableContributorsLazyQuery: () => [spaceQuery],
  useForumMentionableContributorsLazyQuery: () => [vi.fn()],
}));
vi.mock('@/domain/space/context/useSpace', () => ({ useSpace: () => ({ space: { id: 'space-1' } }) }));
vi.mock('@/domain/space/hooks/useSubSpace', () => ({ useSubSpace: () => ({ subspace: { id: '' } }) }));

it('maps the mention markup of offered users to their actor ids, once each, and skips organizations', async () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useMentionableContributors());
  const found = result.current.search('a');
  await act(async () => vi.runAllTimersAsync());
  await found;
  vi.useRealTimers();
  expect(
    result.current.mentionedUserIds(
      '[@Ann](https://x/user/ann) [@Acme](https://x/organization/acme) [@Ann](https://x/user/ann) [@Zed](https://x/user/zed)'
    )
  ).toEqual(['user-1']);
});
