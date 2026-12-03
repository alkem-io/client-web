import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { useCrdOrganizationProfilePageData } from '../useCrdOrganizationProfilePageData';

const mocks = vi.hoisted(() => ({
  hostedQuery: vi.fn(),
  currentUser: vi.fn(),
  refetch: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativePublicProfileHostedQuery: mocks.hostedQuery,
}));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));
vi.mock('@/domain/community/organization/hooks/useOrganizationContext', () => ({
  useOrganizationContext: () => ({
    loading: false,
    refresh: mocks.refresh,
    native: { id: 'org-1', about: { references: [] }, website: 'https://example.test' },
  }),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: mocks.currentUser,
}));

describe('the native organization profile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.refetch.mockResolvedValue(undefined);
    mocks.currentUser.mockReturnValue({ isAuthenticated: true, loadingMe: false });
    mocks.hostedQuery.mockReturnValue({ refetch: mocks.refetch, loading: false });
  });

  test('uses the organization ID for the separate hosted read and maps its returned faces', () => {
    mocks.hostedQuery.mockReturnValue({
      loading: false,
      data: {
        node: {
          id: 'org-1',
          hosted: {
            agents: [{ id: 'agent', url: '/vc/agent', about: { displayName: 'Organisation helper' } }],
            packs: [],
            homepages: [],
          },
        },
      },
    });
    const { result } = renderHook(() => useCrdOrganizationProfilePageData());
    expect(mocks.hostedQuery).toHaveBeenCalledWith({ variables: { id: 'org-1' }, skip: false });
    expect(result.current.accountResources?.virtualContributors[0]?.profile).toMatchObject({
      url: '/vc/agent',
      displayName: 'Organisation helper',
    });
  });

  test('keeps the profile when its hosted read is unavailable', () => {
    mocks.hostedQuery.mockReturnValue({ loading: false, error: new Error('UNAVAILABLE') });
    const { result } = renderHook(() => useCrdOrganizationProfilePageData());
    expect(result.current.hostedUnavailable).toBe(true);
    expect(result.current.org?.id).toBe('org-1');
    expect(result.current.references).toEqual([{ id: '_website', name: 'website', uri: 'https://example.test' }]);
  });

  test('leaves hosted resources unread until authentication and refreshes both reads after joining', () => {
    mocks.currentUser.mockReturnValue({ isAuthenticated: false, loadingMe: true });
    const { result, rerender } = renderHook(() => useCrdOrganizationProfilePageData());
    expect(mocks.hostedQuery).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
    expect(result.current.loading.account).toBe(true);
    mocks.currentUser.mockReturnValue({ isAuthenticated: true, loadingMe: false });
    rerender();
    result.current.refreshOrganization();
    expect(mocks.refresh).toHaveBeenCalledOnce();
    expect(mocks.refetch).toHaveBeenCalledOnce();
  });
});
