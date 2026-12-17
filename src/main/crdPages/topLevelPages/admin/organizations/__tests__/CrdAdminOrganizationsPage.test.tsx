import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import CrdAdminOrganizationsPage from '../CrdAdminOrganizationsPage';

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${JSON.stringify(opts)}` : key),
  }),
}));

const navigateMock = vi.fn();
vi.mock('@/core/routing/useNavigate', () => ({ default: () => navigateMock }));

const onDelete = vi.fn();
const handleVerification = vi.fn();
const fetchMore = vi.fn();
const onSearchTermChange = vi.fn();
const assignLicensePlan = vi.fn();
const revokeLicensePlan = vi.fn();
const orgHookMock = vi.fn();
vi.mock('@/domain/platformAdmin/domain/organizations/usePlatformAdminOrganizationsList', () => ({
  default: () => orgHookMock(),
}));

const accessGuardMock = vi.fn();
vi.mock('../../useAdminAccessGuard', () => ({
  useAdminAccessGuard: () => accessGuardMock(),
}));

const canManageLicensePlansMock = vi.fn();
vi.mock('@/domain/platformAdmin/domain/licensing/useCanManageLicensePlans', () => ({
  useLicensePlanAuthority: () => ({ allowed: canManageLicensePlansMock(), unavailable: false }),
}));

const baseReturn = {
  organizations: [
    {
      id: 'o1',
      value: 'Acme',
      url: '/org/acme',
      verified: true,
      accountId: 'a1',
      activeLicensePlanIds: ['free'],
      orgPrivileges: ['READ', 'UPDATE', 'PARK_ACTOR_SCRUB'],
      verificationPrivileges: ['READ', 'VERIFY_ORGANIZATION'],
    },
    {
      id: 'o2',
      value: 'Globex',
      url: '/org/globex',
      verified: false,
      accountId: 'a2',
      activeLicensePlanIds: [],
      orgPrivileges: ['READ', 'UPDATE', 'PARK_ACTOR_SCRUB'],
      verificationPrivileges: ['READ', 'VERIFY_ORGANIZATION'],
    },
  ],
  loading: false,
  onDelete,
  handleVerification,
  searchTerm: '',
  onSearchTermChange,
  fetchMore,
  hasMore: false,
  pageSize: 10,
  firstPageSize: 10,
  licensePlans: [
    { id: 'free', name: 'Free', sortOrder: 1 },
    { id: 'plus', name: 'Plus', sortOrder: 2 },
  ],
  assignLicensePlan,
  revokeLicensePlan,
  error: undefined,
};

beforeEach(() => {
  vi.clearAllMocks();
  orgHookMock.mockReturnValue(baseReturn);
  accessGuardMock.mockReturnValue({ loading: false, isPlatformAdmin: true, canCreateOrganization: true });
  canManageLicensePlansMock.mockReturnValue(true);
});

describe('CrdAdminOrganizationsPage', () => {
  test('renders organizations with a verification column', () => {
    render(<CrdAdminOrganizationsPage />);
    expect(screen.getByRole('link', { name: 'Acme' })).toHaveAttribute('href', '/org/acme');
    expect(screen.getByText('organizations.verified')).toBeInTheDocument();
    expect(screen.getByText('organizations.notVerified')).toBeInTheDocument();
  });

  test('verification toggle delegates to the hook', async () => {
    render(<CrdAdminOrganizationsPage />);
    const toggles = screen.getAllByRole('button', { name: 'organizations.toggleVerification' });
    await userEvent.click(toggles[0]);
    expect(handleVerification).toHaveBeenCalledWith(expect.objectContaining({ id: 'o1' }));
  });

  test('organization deletion requires the row privilege and always sends SCRUB', async () => {
    accessGuardMock.mockReturnValue({ canParkKeepingData: true });
    orgHookMock.mockReturnValue({
      ...baseReturn,
      organizations: [baseReturn.organizations[0], { ...baseReturn.organizations[1], orgPrivileges: ['READ'] }],
    });
    render(<CrdAdminOrganizationsPage />);
    await userEvent.click(screen.getByRole('button', { name: 'table.delete' }));
    expect(onDelete).not.toHaveBeenCalled();
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).queryByRole('checkbox', { name: 'table.scrubActorOption' })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'table.delete' }));
    expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 'o1' }), 'SCRUB');
  });

  test('license-plans action opens the dialog and assign delegates to the hook', async () => {
    render(<CrdAdminOrganizationsPage />);
    await userEvent.click(screen.getAllByRole('button', { name: 'licensePlans.manage' })[0]);
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'licensePlans.assign' }));
    expect(assignLicensePlan).toHaveBeenCalledWith('a1', 'plus');
  });

  test('"New organization" navigates to the create route', async () => {
    render(<CrdAdminOrganizationsPage />);
    await userEvent.click(screen.getByRole('button', { name: /organizations\.new/ }));
    expect(navigateMock).toHaveBeenCalledWith('/admin/organizations/new');
  });

  test('edit row action navigates to the edit route', async () => {
    render(<CrdAdminOrganizationsPage />);
    await userEvent.click(screen.getAllByRole('button', { name: 'organizations.edit' })[0]);
    expect(navigateMock).toHaveBeenCalledWith('/admin/organizations/o1/edit');
  });

  // client-7: Edit/Verify are per-row privilege capabilities, not admin standing.
  test('a row without Update/verification privileges shows delete but no edit and no verify button', () => {
    orgHookMock.mockReturnValue({
      ...baseReturn,
      organizations: [
        {
          id: 'o1',
          value: 'Acme',
          url: '/org/acme',
          verified: true,
          accountId: 'a1',
          activeLicensePlanIds: ['free'],
          orgPrivileges: ['READ', 'PARK_ACTOR_SCRUB'],
          verificationPrivileges: ['READ'],
        },
      ],
    });
    render(<CrdAdminOrganizationsPage />);
    expect(screen.queryByRole('button', { name: 'organizations.edit' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'organizations.toggleVerification' })).toBeNull();
    expect(screen.getByRole('button', { name: 'table.delete' })).toBeInTheDocument();
  });

  test('"New organization" is absent without CreateOrganization', () => {
    accessGuardMock.mockReturnValue({ loading: false, isPlatformAdmin: true, canCreateOrganization: false });
    render(<CrdAdminOrganizationsPage />);
    expect(screen.queryByRole('button', { name: /organizations\.new/ })).toBeNull();
  });

  test('license-plans action is absent without the manage-license-plans capability', () => {
    canManageLicensePlansMock.mockReturnValue(false);
    render(<CrdAdminOrganizationsPage />);
    expect(screen.queryByRole('button', { name: 'licensePlans.manage' })).toBeNull();
  });
});
