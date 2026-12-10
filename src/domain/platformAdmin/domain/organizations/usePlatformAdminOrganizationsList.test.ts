import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VerificationState } from '@/core/apollo/generated-v2/graphql-schema';
import usePlatformAdminOrganizationsList from './usePlatformAdminOrganizationsList';

const notify = vi.fn();
const verify = vi.fn();
const list = vi.fn();
const assign = vi.fn();
const revoke = vi.fn();
const park = vi.fn();
const fetchMore = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeAdminOrganizationsQuery: (options: unknown) => list(options),
  useNativeAdminAccountPlansQuery: () => ({ data: { plans: [{ id: 'plan', name: 'Base', sortOrder: 1 }] } }),
  useNativeAdminVerifyOrganizationMutation: () => [verify],
  useNativeAdminParkOrganizationMutation: () => [park],
  useNativeAdminAssignAccountPlanMutation: () => [assign],
  useNativeAdminRevokeAccountPlanMutation: () => [revoke],
}));

const item = { id: 'org', value: 'Organization', url: '/org/synthetic' };
const setup = (verification: (typeof VerificationState)[keyof typeof VerificationState] | null) => {
  list.mockReturnValue({
    data: {
      actors: {
        totalCount: 19,
        pageInfo: { endCursor: 'cursor', hasNextPage: true },
        edges: [
          {
            node: {
              __typename: 'Organization',
              id: item.id,
              url: item.url,
              about: { displayName: item.value },
              verification,
              can: { privileges: ['VERIFY_ORGANIZATION'] },
              account: { id: 'account', planAssignments: [{ id: 'assignment', plan: { id: 'plan' } }] },
            },
          },
        ],
      },
    },
    loading: false,
    fetchMore,
  });
  return renderHook(usePlatformAdminOrganizationsList);
};

beforeEach(() => {
  vi.clearAllMocks();
  verify.mockReset().mockResolvedValue({ data: {} });
  fetchMore.mockResolvedValue(undefined);
});

describe('native organization administration', () => {
  it('uses the server cursor and keeps the oldest-first ten-row name search', async () => {
    const { result } = setup(VerificationState.Verified);
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ variables: { first: 10, search: undefined } }));
    expect(result.current.total).toBe(19);
    expect(result.current.organizations[0]).toMatchObject({ verified: true, activeLicensePlanIds: ['plan'] });
    act(() => result.current.onSearchTermChange('synthetic'));
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ variables: { first: 10, search: 'synthetic' } }));
    await act(async () => result.current.fetchMore());
    expect(fetchMore).toHaveBeenCalledWith(expect.objectContaining({ variables: { first: 10, after: 'cursor' } }));
  });

  it('uses organization and assignment IDs for native removal and plan changes', async () => {
    const { result } = setup(VerificationState.Verified);
    await act(async () => {
      await result.current.onDelete(item);
      await result.current.assignLicensePlan('account', 'plan');
      await result.current.revokeLicensePlan('account', 'plan');
    });
    expect(park).toHaveBeenCalledWith({ variables: { id: 'org', mode: 'SCRUB' } });
    expect(assign).toHaveBeenCalledWith({ variables: { target: 'account', plan: 'plan' } });
    expect(revoke).toHaveBeenCalledWith({ variables: { id: 'assignment' } });
  });

  it('requests verification and then uses the declared manual edge', async () => {
    const { result } = setup(VerificationState.NotVerified);
    await act(async () => result.current.handleVerification(item));
    expect(verify.mock.calls.map(([options]) => options.variables)).toEqual([
      { id: 'org', event: 'verification_request' },
      { id: 'org', event: 'manually_verify' },
    ]);
  });

  it('shows a refusal on the existing verification control', async () => {
    verify.mockRejectedValue(new Error('Verification unavailable'));
    const { result } = setup(VerificationState.Verified);
    await act(async () => result.current.handleVerification(item));
    expect(verify).toHaveBeenCalledWith({ variables: { id: 'org', event: 'reset' } });
    expect(notify).toHaveBeenCalledWith('apollo.errors.userMessages.operations.notAvailableYet', 'error');
  });

  it('preserves a masked verification value', () => {
    const { result } = setup(null);
    expect(result.current.organizations[0].verified).toBeUndefined();
  });
});
