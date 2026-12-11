import { renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import useUserPageRouteContext from '../useUserPageRouteContext';

const mocks = vi.hoisted(() => ({ faceQuery: vi.fn() }));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({ useNativeUserPageFaceQuery: mocks.faceQuery }));
vi.mock('@/domain/community/user/routing/useUserRouteContext', () => ({
  default: () => ({ userId: 'user-1', loading: false, getProfileUrl: (url: string) => url, isOnMeRoute: false }),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: undefined, loading: false }),
}));

describe('the user page route context', () => {
  test('builds the skills and keywords tagsets from the user, not from the core About facets', () => {
    mocks.faceQuery.mockReturnValue({
      loading: false,
      data: {
        node: {
          id: 'user-1',
          url: '/user/user-1',
          skills: ['Facilitation', 'Systems thinking'],
          keywords: ['Climate', 'Energy transition'],
          about: {
            displayName: 'User One',
            // The server answers null for the label-set facets.
            core: [
              { namespace: 'core', name: 'skills', value: null },
              { namespace: 'core', name: 'keywords', value: null },
            ],
          },
        },
      },
    });

    const { result } = renderHook(() => useUserPageRouteContext(true));

    expect(mocks.faceQuery).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { id: 'user-1', details: true } })
    );
    const tagsets = result.current.userModel?.profile?.tagsets;
    expect(tagsets?.find(tagset => tagset.name === 'skills')?.tags).toEqual(['Facilitation', 'Systems thinking']);
    expect(tagsets?.find(tagset => tagset.name === 'keywords')?.tags).toEqual(['Climate', 'Energy transition']);
  });

  test('leaves both tagsets empty when the label sets were not requested', () => {
    mocks.faceQuery.mockReturnValue({
      loading: false,
      data: { node: { id: 'user-1', url: '/user/user-1', about: { displayName: 'User One' } } },
    });

    const { result } = renderHook(() => useUserPageRouteContext());

    expect(result.current.userModel?.profile?.tagsets?.map(tagset => tagset.tags)).toEqual([[], []]);
  });
});
