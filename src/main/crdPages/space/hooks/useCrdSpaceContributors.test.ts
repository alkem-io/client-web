import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContributorTypeId } from '@/crd/forms/callout/types';
import { useCrdSpaceContributors } from './useCrdSpaceContributors';

const { usePost, useDetail, useCards } = vi.hoisted(() => ({
  usePost: vi.fn(),
  useDetail: vi.fn(),
  useCards: vi.fn(),
}));
vi.mock('@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails', () => ({ useCachedPost: usePost }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  usePostDetailQuery: useDetail,
  useSpaceContributorCardsQuery: useCards,
}));

const post = {
  content: {
    __typename: 'ContributorsContent',
    settings: { types: ['organization', 'user'], default_type: 'organization' },
    counts: [
      { type: 'organization', count: 1 },
      { type: 'user', count: 1 },
    ],
  },
};

beforeEach(() => {
  usePost.mockReset();
  useDetail.mockReset().mockReturnValue({});
  useCards.mockReset().mockReturnValue({});
});

it('loads only the active kind, with all-type counts from the cached post', () => {
  usePost.mockReturnValue(post);
  useCards.mockImplementation(({ variables }: { variables: { actorType: string } }) => ({
    data: {
      post: {
        content: {
          __typename: 'ContributorsContent',
          contributorDetails: [
            {
              actor: { id: variables.actorType, actorType: variables.actorType, about: { displayName: 'Contributor' } },
              roleLabel: 'lead',
              joinedDate: null,
            },
          ],
        },
      },
    },
  }));
  const { result, rerender } = renderHook(
    ({ type }: { type?: ContributorTypeId }) => useCrdSpaceContributors('post', type),
    { initialProps: {} }
  );
  expect(useDetail).toHaveBeenLastCalledWith({ variables: { id: 'post' }, skip: true });
  expect(useCards).toHaveBeenLastCalledWith({ variables: { post: 'post', actorType: 'organization' }, skip: false });
  expect(result.current.getCards('organization')).toMatchObject([{ id: 'organization', roleLabel: 'lead' }]);
  expect(result.current.getCards('user')).toBeUndefined();
  expect(result.current.counts).toMatchObject({ users: 1, organizations: 1 });

  rerender({ type: 'user' });
  expect(useCards).toHaveBeenLastCalledWith({ variables: { post: 'post', actorType: 'user' }, skip: false });
  expect(result.current.getCards('user')).toMatchObject([{ id: 'user' }]);
  expect(result.current.getCards('organization')).toBeUndefined();
});

it('waits for the cold post settings and keeps withheld cards undisclosed', () => {
  const { result, rerender } = renderHook(() => useCrdSpaceContributors('post'));
  expect(useDetail).toHaveBeenLastCalledWith({ variables: { id: 'post' }, skip: false });
  expect(useCards).toHaveBeenLastCalledWith(expect.objectContaining({ skip: true }));
  useDetail.mockReturnValue({ data: { post } });
  useCards.mockReturnValue({
    data: { post: { content: { __typename: 'ContributorsContent', contributorDetails: null } } },
  });
  rerender();
  expect(result.current.getCards('organization')).toBeUndefined();
});

const directoryKinds = [
  ['user', 'user'],
  ['organization', 'organization'],
  ['virtualContributor', 'virtual_contributor'],
] as const;

describe.each(['standalone', 'board'] as const)('#172 directory in a %s post', shape => {
  const framing = <T>(content: T) =>
    shape === 'board' ? { __typename: 'TaskBoardContent', framing: content } : content;

  it.each([
    { mode: 'Follow space visibility', viewer: 'signed out', users: 1, organizations: 1, virtualContributors: 1 },
    {
      mode: 'Follow space visibility',
      viewer: 'guest denied metadata on one organization',
      users: 1,
      organizations: 0,
      virtualContributors: 1,
    },
    { mode: 'Members only', viewer: 'signed out', users: 0, organizations: 1, virtualContributors: 1 },
    {
      mode: 'Members only',
      viewer: 'nonmember denied metadata on one VC',
      users: 0,
      organizations: 1,
      virtualContributors: 0,
    },
    { mode: 'Members only', viewer: 'member', users: 1, organizations: 1, virtualContributors: 1 },
  ])(
    'renders the served cards and counts with $mode for a $viewer',
    ({ users, organizations, virtualContributors }) => {
      const expected = { users, organizations, virtualContributors };
      const countByKind = { user: users, organization: organizations, virtual_contributor: virtualContributors };

      usePost.mockReturnValue({
        content: framing({
          __typename: 'ContributorsContent',
          settings: { types: directoryKinds.map(([, wire]) => wire), default_type: 'user' },
          counts: directoryKinds.map(([, wire]) => ({ type: wire, count: countByKind[wire] })),
        }),
      });
      useCards.mockImplementation(({ variables }: { variables: { actorType: keyof typeof countByKind } }) => {
        const { actorType } = variables;
        return {
          data: {
            post: {
              content: framing({
                __typename: 'ContributorsContent',
                contributorDetails: countByKind[actorType]
                  ? [
                      {
                        actor: { id: actorType, actorType, about: { displayName: 'Admitted contributor' } },
                        roleLabel: 'lead',
                      },
                    ]
                  : [],
              }),
            },
          },
        };
      });

      const { result, rerender } = renderHook(
        ({ type }: { type: ContributorTypeId }) => useCrdSpaceContributors('post', type),
        { initialProps: { type: 'user' } }
      );
      for (const [type, wire] of directoryKinds) {
        rerender({ type });
        expect(useCards).toHaveBeenLastCalledWith({ variables: { post: 'post', actorType: wire }, skip: false });
        expect(result.current.counts).toEqual(expected);
        expect(result.current.getCards(type)?.map(card => card.id)).toEqual(countByKind[wire] ? [wire] : []);
      }
    }
  );
});
