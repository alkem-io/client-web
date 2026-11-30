import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MembershipStatus } from '@/core/apollo/generated-v2/graphql-schema';

const runJoin = vi.fn();
const notify = vi.fn();

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({ data: { viewer: { actor: { id: 'me' } } } }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useJoinOrganizationMutation: () => [runJoin, { loading: false }],
}));

import { mapEligibilityToAction, useOrganizationAssociateAction } from './useOrganizationAssociateAction';

describe('mapEligibilityToAction (062, T004)', () => {
  it('maps the verdicts and keeps membership and pending states ahead of entry actions', () => {
    const can = { join: true, apply: true };
    expect(mapEligibilityToAction({ isAuthenticated: false, can })).toBe('login');
    expect(mapEligibilityToAction({ isAuthenticated: true, status: MembershipStatus.Member, can })).toBe('none');
    expect(mapEligibilityToAction({ isAuthenticated: true, status: MembershipStatus.Invited, can })).toBe('respond');
    expect(mapEligibilityToAction({ isAuthenticated: true, status: MembershipStatus.Applied, can })).toBe(
      'pending-application'
    );
    expect(mapEligibilityToAction({ isAuthenticated: true, can })).toBe('join');
    expect(mapEligibilityToAction({ isAuthenticated: true, can: { ...can, join: false } })).toBe('apply');
    expect(mapEligibilityToAction({ isAuthenticated: true, can: { join: false, apply: false } })).toBe('closed');
    expect(mapEligibilityToAction({ isAuthenticated: true })).toBe('none');
  });
});

describe('useOrganizationAssociateAction — joining reports exactly one message per failure', () => {
  const renderJoin = () =>
    renderHook(() =>
      useOrganizationAssociateAction({
        organization: 'org-1',
        can: { join: true, apply: false },
        isAuthenticated: true,
        onJoined: vi.fn(),
      })
    );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('owns its error handling so the global link stays quiet, and toasts the eligibility refusal once', async () => {
    runJoin.mockRejectedValueOnce(
      new ApolloError({
        graphQLErrors: [{ message: 'not eligible', extensions: { code: 'NOT_FOUND' } } as never],
      })
    );
    const { result } = renderJoin();

    await act(async () => {
      await result.current.onJoin();
    });

    expect(runJoin).toHaveBeenCalledWith({ variables: { actor: 'me', organization: 'org-1' } });
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('orgProfile.associate.joinNotEligible', 'error');
  });

  it('toasts a generic join failure once', async () => {
    runJoin.mockRejectedValueOnce(new Error('nope'));
    const { result } = renderJoin();

    await act(async () => {
      await result.current.onJoin();
    });

    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('orgProfile.associate.joinError', 'error');
  });
});
