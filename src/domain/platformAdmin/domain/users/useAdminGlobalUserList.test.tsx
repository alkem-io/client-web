import { renderHook } from '@testing-library/react';
import { print } from 'graphql';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import useAdminGlobalUserList from './useAdminGlobalUserList';

const park = vi.fn((_options: unknown) => Promise.resolve({}));
const parkOptions = vi.fn();
const usersQuery = vi.fn();
const canManageLicensePlans = vi.fn(() => false);
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeAdminUsersQuery: (options: unknown) => usersQuery(options),
  useNativeAdminAccountPlansQuery: () => ({ data: undefined }),
  useNativeAdminAssignAccountPlanMutation: () => [vi.fn()],
  useNativeAdminRevokeAccountPlanMutation: () => [vi.fn()],
  useNativeAdminParkUserMutation: (options: unknown) => {
    parkOptions(options);
    return [park, { loading: false }];
  },
}));
vi.mock('@/domain/platformAdmin/domain/licensing/useCanManageLicensePlans', () => ({
  useLicensePlanAuthority: () => ({ allowed: canManageLicensePlans(), unavailable: false }),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

const userNode = (account: object) => ({
  __typename: 'User',
  id: 'user-1',
  url: '/user/ada',
  about: { displayName: 'Ada' },
  email: 'ada@example.org',
  account,
});
const usersResult = (account: object) => ({
  data: {
    actors: { edges: [{ node: userNode(account) }], pageInfo: { endCursor: null, hasNextPage: false }, totalCount: 1 },
  },
  loading: false,
  error: undefined,
  fetchMore: vi.fn(),
});

beforeEach(() => {
  vi.clearAllMocks();
  canManageLicensePlans.mockReturnValue(false);
  usersQuery.mockReturnValue({ data: undefined, loading: false, error: undefined, fetchMore: vi.fn() });
});

describe('useAdminGlobalUserList on server-go', () => {
  test('deleting a user submits the selected mode and refreshes the list', () => {
    const { result } = renderHook(() => useAdminGlobalUserList());
    result.current.onDelete({ id: 'user-1', value: 'Ada', url: '' }, 'KEPT');
    expect(park).toHaveBeenCalledWith({ variables: { id: 'user-1', mode: 'KEPT' } });
    expect(parkOptions).toHaveBeenCalledWith(expect.objectContaining({ refetchQueries: ['NativeAdminUsers'] }));
  });

  test('a caller without licence plan authority lists users without asking for plan assignments', () => {
    usersQuery.mockReturnValue(usersResult({ id: 'account-1' }));
    const { result } = renderHook(() => useAdminGlobalUserList());
    expect(usersQuery).toHaveBeenCalledWith(
      expect.objectContaining({ variables: expect.objectContaining({ withPlans: false }) })
    );
    expect(result.current.userList).toEqual([
      expect.objectContaining({ id: 'user-1', accountId: 'account-1', activeLicensePlanIds: undefined }),
    ]);
  });

  test('a caller with licence plan authority reads the plan assignments with the list', () => {
    canManageLicensePlans.mockReturnValue(true);
    usersQuery.mockReturnValue(
      usersResult({ id: 'account-1', planAssignments: [{ id: 'assignment-1', plan: { id: 'plan-1' } }] })
    );
    const { result } = renderHook(() => useAdminGlobalUserList());
    expect(usersQuery).toHaveBeenCalledWith(
      expect.objectContaining({ variables: expect.objectContaining({ withPlans: true }) })
    );
    expect(result.current.userList[0].activeLicensePlanIds).toEqual(['plan-1']);
  });

  test('the list query selects plan assignments only behind the withPlans flag', async () => {
    const { NativeAdminUsersDocument } = await vi.importActual<
      typeof import('@/core/apollo/generated-v2/apollo-hooks')
    >('@/core/apollo/generated-v2/apollo-hooks');
    expect(print(NativeAdminUsersDocument)).toContain('planAssignments @include(if: $withPlans)');
  });
});
