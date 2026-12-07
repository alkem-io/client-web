import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import CrdOrgSettingsTab from './CrdOrgSettingsTab';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  save: vi.fn(),
  setSecondFactor: vi.fn(),
  refetch: vi.fn(),
  report: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, ready: true }) }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => mocks.report }));
vi.mock('@/domain/community/organization/hooks/useOrganizationContext', () => ({
  useOrganizationContext: () => ({ organizationId: 'org-1', loading: false }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  NativeOrganizationProfileDocument: {},
  NativeRouteResolutionDocument: {},
  useV2OrganizationSettingsQuery: mocks.query,
  useV2SaveOrganizationSettingsMutation: () => [mocks.save],
  useV2SetOrganizationSecondFactorMutation: () => [mocks.setSecondFactor],
}));

const settings = {
  membership: { allow_space_invitations: true },
  allow_domain_join: false,
  allow_applications: true,
  contribution_roles_publicly_visible: true,
  security: { second_factor_required: false },
};
const data = (value: Record<string, unknown> | null) => ({
  node: { id: 'org-1', __typename: 'Organization', settings: value },
});
const securitySwitch = () => screen.getByRole('switch', { name: 'org.settings.security.requireSecondFactorLabel' });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.query.mockReturnValue({ data: data(settings), loading: false, refetch: mocks.refetch });
  mocks.refetch.mockResolvedValue({ data: data(settings) });
});

test('native toggles reread merged values and preserve unrelated writable settings', async () => {
  mocks.refetch.mockResolvedValue({ data: data({ ...settings, allow_domain_join: true }) });
  render(<CrdOrgSettingsTab />);
  await userEvent.click(screen.getByRole('switch', { name: 'org.settings.membership.allowSpaceInvitationsLabel' }));
  await waitFor(() =>
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          id: 'org-1',
          value: {
            membership: { allow_space_invitations: false },
            allow_domain_join: true,
            allow_applications: true,
            contribution_roles_publicly_visible: true,
          },
        },
      })
    )
  );
  expect(mocks.setSecondFactor).not.toHaveBeenCalled();
});

test('a refused second-factor change reverts and reports exactly once', async () => {
  const refusal = new Error('refused');
  mocks.setSecondFactor.mockRejectedValue(refusal);
  render(<CrdOrgSettingsTab />);
  await userEvent.click(securitySwitch());
  await waitFor(() => expect(securitySwitch()).toHaveAttribute('aria-checked', 'false'));
  expect(mocks.setSecondFactor).toHaveBeenCalledWith({ variables: { id: 'org-1', required: true } });
  expect(mocks.report).toHaveBeenCalledExactlyOnceWith(refusal);
  expect(mocks.save).not.toHaveBeenCalled();
});

test('a successful second-factor change shows the refetched value', async () => {
  mocks.refetch.mockImplementation(async () => {
    const changed = data({ ...settings, security: { second_factor_required: true } });
    mocks.query.mockReturnValue({ data: changed, loading: false, refetch: mocks.refetch });
    return { data: changed };
  });
  render(<CrdOrgSettingsTab />);
  await userEvent.click(securitySwitch());
  await waitFor(() => expect(securitySwitch()).not.toBeDisabled());
  expect(securitySwitch()).toHaveAttribute('aria-checked', 'true');
  expect(mocks.refetch).toHaveBeenCalledOnce();
});

test('an unreadable setting cannot be replaced with an empty object', () => {
  mocks.query.mockReturnValue({ loading: false, data: data(null) });
  render(<CrdOrgSettingsTab />);
  expect(screen.getByText('tabs.unavailable')).toBeVisible();
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  expect(mocks.save).not.toHaveBeenCalled();
});

test('show the loading skeleton while the first read is pending', () => {
  mocks.query.mockReturnValue({ loading: true });
  const { container } = render(<CrdOrgSettingsTab />);
  expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull();
});
