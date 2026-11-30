import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { useCrdOrganizationProfilePageData } from '../useCrdOrganizationProfilePageData';

const mocks = vi.hoisted(() => ({
  hostedQuery: vi.fn(),
  currentUser: vi.fn(),
  refetchQueries: vi.fn(),
  refresh: vi.fn(),
  hosted: undefined as unknown,
}));

vi.mock('@apollo/client', () => ({
  useApolloClient: () => ({ refetchQueries: mocks.refetchQueries }),
}));

vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useOrganizationHostedResourcesQuery: mocks.hostedQuery,
  OrganizationInfoDocument: 'OrganizationInfoDocument',
  OrganizationHostedResourcesDocument: 'OrganizationHostedResourcesDocument',
}));
vi.mock('@/domain/community/organization/hooks/useOrganizationContext', () => ({
  useOrganizationContext: () => ({
    organization: { id: 'org-1' },
    loading: false,
    refresh: mocks.refresh,
    native: { id: 'org-1', about: { references: [] }, website: 'https://example.test', hosted: mocks.hosted },
  }),
}));
vi.mock('@/domain/community/organization/useOrganization/useOrganization', () => ({
  default: () => ({ loading: false }),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: mocks.currentUser,
}));

describe('useCrdOrganizationProfilePageData', () => {
  beforeEach(() => {
    mocks.hostedQuery.mockReset();
    mocks.hostedQuery.mockImplementation(({ skip }: { skip: boolean }) => ({ data: undefined, loading: !skip }));
    mocks.refresh.mockReset();
    mocks.refetchQueries.mockReset();
    mocks.hosted = undefined;
  });

  test('maps hosted resources from the same organization face when it serves them', () => {
    mocks.currentUser.mockReturnValue({ isAuthenticated: true, loadingMe: false });
    mocks.hosted = {
      agents: [{ id: 'agent', url: '/vc/agent', about: { displayName: 'Organisation helper' } }],
      packs: [],
      homepages: [],
    };
    const { result } = renderHook(() => useCrdOrganizationProfilePageData());
    expect(result.current.accountResources?.virtualContributors[0]?.profile).toMatchObject({
      url: '/vc/agent',
      displayName: 'Organisation helper',
    });
  });

  test('maps references from the native organization face and reuses its refresh', () => {
    mocks.currentUser.mockReturnValue({ isAuthenticated: true, loadingMe: false });
    const { result } = renderHook(() => useCrdOrganizationProfilePageData());

    expect(result.current.references).toEqual([{ id: '_website', name: 'website', uri: 'https://example.test' }]);
    result.current.refreshOrganization();
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });

  test('the hosted resources read opts out of the global error toast', () => {
    mocks.currentUser.mockReturnValue({ isAuthenticated: true, loadingMe: false });
    renderHook(() => useCrdOrganizationProfilePageData());

    expect(mocks.hostedQuery).toHaveBeenCalledWith(
      expect.objectContaining({ context: { skipGlobalErrorHandler: true } })
    );
  });

  test('hosted resources stay loading while auth is still resolving', () => {
    mocks.currentUser.mockReturnValue({ isAuthenticated: false, loadingMe: true });
    const { result } = renderHook(() => useCrdOrganizationProfilePageData());

    expect(mocks.hostedQuery).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
    expect(result.current.loading.account).toBe(true);
  });

  test('a guest resolves to not loading once auth is known', () => {
    mocks.currentUser.mockReturnValue({ isAuthenticated: false, loadingMe: false });
    const { result } = renderHook(() => useCrdOrganizationProfilePageData());

    expect(result.current.loading.account).toBe(false);
    expect(result.current.loadingMe).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
  });

  test('refreshing after a membership change refetches the hosted resources with the organization', () => {
    mocks.currentUser.mockReturnValue({ isAuthenticated: true, loadingMe: false });
    const { result } = renderHook(() => useCrdOrganizationProfilePageData());

    result.current.refreshOrganization();

    expect(mocks.refetchQueries).toHaveBeenCalledWith({
      include: expect.arrayContaining(['OrganizationInfoDocument', 'OrganizationHostedResourcesDocument']),
    });
  });
});
