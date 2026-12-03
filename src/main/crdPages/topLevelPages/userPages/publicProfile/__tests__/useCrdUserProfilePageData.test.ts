import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { useCrdUserProfilePageData } from '../useCrdUserProfilePageData';

const mocks = vi.hoisted(() => ({
  hostedQuery: vi.fn(),
  currentUser: vi.fn(),
  route: vi.fn(),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativePublicProfileHostedQuery: mocks.hostedQuery,
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: mocks.currentUser,
}));
vi.mock('../../useCanEditSettings', () => ({ default: () => ({ canEditSettings: false }) }));
vi.mock('../../useUserPageRouteContext', () => ({ default: mocks.route }));

describe('the native user profile', () => {
  beforeEach(() => {
    mocks.hostedQuery.mockReturnValue({ loading: false });
    mocks.currentUser.mockReturnValue({ isAuthenticated: true, loadingMe: false });
    mocks.route.mockReturnValue({ userId: 'user-1', loading: false });
  });

  test('uses the native memberships, organization faces and message verdict', () => {
    mocks.route.mockReturnValue({
      userId: 'user-1',
      loading: false,
      nativeUser: {
        can: { message: true },
        memberships: [
          { space: { id: 'active', status: 'ACTIVE' }, roles: ['lead', 'member'] },
          { space: { id: 'archived', status: 'ARCHIVED' }, roles: ['member'] },
          { space: { id: 'inactive', status: 'INACTIVE' }, roles: ['member'] },
        ],
        organizations: [{ organization: { id: 'org-1' } }],
      },
    });
    const { result } = renderHook(() => useCrdUserProfilePageData());
    expect(result.current.isContactable).toBe(true);
    expect(result.current.memberships.map(item => item.space.id)).toEqual(['active', 'inactive']);
    expect(result.current.organizations).toEqual([{ id: 'org-1' }]);
  });

  test('keeps hosted failures local and waits for authentication before requesting them', () => {
    mocks.currentUser.mockReturnValue({ isAuthenticated: false, loadingMe: true });
    const { result, rerender } = renderHook(() => useCrdUserProfilePageData());
    expect(mocks.hostedQuery).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
    expect(result.current.loading.userAccount).toBe(true);

    mocks.currentUser.mockReturnValue({ isAuthenticated: true, loadingMe: false });
    mocks.hostedQuery.mockReturnValue({ error: new Error('UNAVAILABLE'), loading: false });
    rerender();
    expect(mocks.hostedQuery).toHaveBeenCalledWith({ variables: { id: 'user-1' }, skip: false });
    expect(result.current.hostedUnavailable).toBe(true);
    expect(result.current.loading.route).toBe(false);
  });
});
