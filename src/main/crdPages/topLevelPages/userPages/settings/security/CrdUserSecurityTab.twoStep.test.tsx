import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  twoStepProps: [] as Record<string, unknown>[],
  requirementQuery: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
// Upstream's requirement read (#10621): the tab sends it; the native API refuses it until it serves the requirement.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({ useSecondFactorRequirementQuery: harness.requirementQuery }));
vi.mock('@/crd/components/common/ContentUnavailable', () => ({ ContentUnavailable: () => <p>content unavailable</p> }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useUserSecurityAuthenticationMethodsQuery: () => ({ data: undefined, loading: false, refetch: vi.fn() }),
}));
vi.mock('../../useUserPageRouteContext', () => ({
  default: () => ({ userId: 'self', profileUrl: '/user/self', loading: false }),
}));
vi.mock('../../useCanEditUserSettings', () => ({ default: () => ({ isOwner: true, loading: false }) }));
vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
vi.mock('@/core/auth/authentication/hooks/usePasskeyScript', () => ({ default: () => {} }));
vi.mock('./useUserSecuritySettingsFlow', () => ({
  default: () => ({ kind: 'ready', flow: { id: 'flow', ui: { nodes: [] } }, flowWasResumed: false, refetch: vi.fn() }),
}));
vi.mock('./useMcpApiKeys', () => ({
  default: () => ({ keys: [], loading: false, revealData: undefined, createDialogOpen: false }),
}));
vi.mock('@/main/crdPages/auth/twoStepVerificationModel', () => ({ offersTwoStepVerification: () => true }));
vi.mock('@/main/crdPages/auth/TwoStepVerification', () => ({
  TwoStepVerification: (props: Record<string, unknown>) => {
    harness.twoStepProps.push(props);
    return <div>two-step verification</div>;
  },
}));
vi.mock('@/crd/components/user/settings/UserSecurityTabView', () => ({
  UserSecurityTabView: ({ twoStepVerificationSection }: { twoStepVerificationSection: ReactNode }) => (
    <section>{twoStepVerificationSection}</section>
  ),
}));
vi.mock('@/main/cookies/CrdCookieSettingsSection', () => ({ CrdCookieSettingsSection: () => null }));
vi.mock('./ConnectedAccountsSection', () => ({ ConnectedAccountsSection: () => null }));
vi.mock('./PasswordChangeForm', () => ({ default: () => null }));
vi.mock('@/crd/components/auth/CrdKratosFlow', () => ({ CrdKratosFlow: () => null }));

import CrdUserSecurityTab from './CrdUserSecurityTab';

describe('CrdUserSecurityTab two-step verification', () => {
  beforeEach(() => {
    harness.twoStepProps = [];
    harness.requirementQuery.mockReset();
  });

  it('asks for the second-factor requirement and passes it to the section', () => {
    harness.requirementQuery.mockReturnValue({
      data: { me: { secondFactorRequirement: { covered: false, secondWayNeeded: true } } },
      error: undefined,
    });
    render(<CrdUserSecurityTab />);

    expect(harness.requirementQuery).toHaveBeenCalledWith({ skip: false });
    expect(harness.twoStepProps.at(-1)).toMatchObject({ requirementCovered: false, secondWayNeeded: true });
    expect(screen.queryByText('content unavailable')).not.toBeInTheDocument();
  });

  it('shows the refused requirement read as unavailable in place, and keeps the safe warning', () => {
    harness.requirementQuery.mockReturnValue({ data: undefined, error: new Error('refused') });
    render(<CrdUserSecurityTab />);

    expect(screen.getByText('two-step verification')).toBeInTheDocument();
    expect(screen.getByText('content unavailable')).toBeInTheDocument();
    // Until the requirement is known, removing the last factor warns as if it applies.
    expect(harness.twoStepProps.at(-1)).toMatchObject({ requirementCovered: true });
    expect(harness.twoStepProps.at(-1)?.secondWayNeeded).toBeUndefined();
  });
});
