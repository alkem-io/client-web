import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import useAdminGlobalUserList from './useAdminGlobalUserList';

const park = vi.fn((_options: unknown) => Promise.resolve({}));
const parkOptions = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeAdminUsersQuery: () => ({ data: undefined, loading: false, error: undefined, fetchMore: vi.fn() }),
  useNativeAdminAccountPlansQuery: () => ({ data: undefined }),
  useNativeAdminAssignAccountPlanMutation: () => [vi.fn()],
  useNativeAdminRevokeAccountPlanMutation: () => [vi.fn()],
  useNativeAdminParkUserMutation: (options: unknown) => {
    parkOptions(options);
    return [park, { loading: false }];
  },
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

beforeEach(() => vi.clearAllMocks());

describe('useAdminGlobalUserList on server-go', () => {
  test('deleting a user parks it in SCRUB mode and refreshes the list (FC-I3)', () => {
    const { result } = renderHook(() => useAdminGlobalUserList());
    result.current.onDelete({ id: 'user-1', value: 'Ada', url: '' });
    expect(park).toHaveBeenCalledWith({ variables: { id: 'user-1' } });
    expect(parkOptions).toHaveBeenCalledWith(expect.objectContaining({ refetchQueries: ['NativeAdminUsers'] }));
  });
});
