import { ApolloError } from '@apollo/client';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AuthorizationPrivilege, RoleName } from '@/core/apollo/generated/graphql-schema';
import { RELEVANT_ROLES } from '@/domain/access/RoleSetManager/useRoleSetManager';
import CrdAdminGlobalRolesPage from '../CrdAdminGlobalRolesPage';

const roleLabelKeys = {
  [RoleName.PlatformRolesAdmin]: 'PLATFORM_ROLES_ADMIN',
  [RoleName.PlatformContentFullAccess]: 'PLATFORM_CONTENT_FULL_ACCESS',
  [RoleName.PlatformResourceAdmin]: 'PLATFORM_RESOURCE_ADMIN',
  [RoleName.PlatformSettingsAdmin]: 'PLATFORM_SETTINGS_ADMIN',
  [RoleName.PlatformOperationsAdmin]: 'PLATFORM_OPERATIONS_ADMIN',
  [RoleName.PlatformUsersAdmin]: 'PLATFORM_USERS_ADMIN',
  [RoleName.PlatformSupport]: 'PLATFORM_SUPPORT',
  [RoleName.PlatformLicenseManager]: 'PLATFORM_LICENSE_MANAGER',
  [RoleName.PlatformSpacesReader]: 'PLATFORM_SPACES_READER',
  [RoleName.PlatformAuditReader]: 'PLATFORM_AUDIT_READER',
  [RoleName.FeatureBetaTester]: 'FEATURE_BETA_TESTER',
  [RoleName.FeatureVirtualAssistant]: 'FEATURE_VIRTUAL_ASSISTANT',
  [RoleName.FeatureOrganizationCreator]: 'FEATURE_ORGANIZATION_CREATOR',
  [RoleName.FeatureVcCampaign]: 'FEATURE_VC_CAMPAIGN',
};

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    ready: true,
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${JSON.stringify(opts)}` : key),
  }),
}));

let mockPathname = `/admin/authorization/roles/${RoleName.PlatformRolesAdmin}`;
vi.mock('react-router-dom', () => ({
  useLocation: () => ({ pathname: mockPathname }),
}));

const navigateMock = vi.fn();
vi.mock('@/core/routing/useNavigate', () => ({ default: () => navigateMock }));

const bothRoleFamilies = [
  AuthorizationPrivilege.PlatformRoleHoldersRead,
  AuthorizationPrivilege.FeatureRoleHoldersRead,
];
let mockMyPrivileges: AuthorizationPrivilege[] | undefined;
let mockLoadingPrivileges = false;
let mockHoldersUnavailable = false;
const write = vi.fn();
const refetch = vi.fn();
const rosterOptions = vi.fn();

vi.mock('../../usePlatformAdminData', () => ({
  usePlatformAdminData: () => ({ privileges: mockMyPrivileges ?? [], loading: mockLoadingPrivileges }),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeConfigurationQuery: () => ({ data: { config: { platformId: 'platform' } } }),
  usePlatformRoleRosterQuery: (options: { skip: boolean }) => {
    rosterOptions(options);
    return {
      loading: false,
      error: mockHoldersUnavailable ? new Error('Roster refused') : undefined,
      refetch,
      data:
        mockHoldersUnavailable || options.skip
          ? undefined
          : {
              members: {
                pageInfo: { hasNextPage: false },
                edges: [
                  {
                    node: {
                      actor: { id: 'u1', actorType: 'user', about: { displayName: 'Alice' }, email: 'alice@x.io' },
                      roles: ['roles-admin', 'feature-vc-campaign'],
                    },
                  },
                  {
                    node: {
                      actor: { id: 'o1', actorType: 'organization', about: { displayName: 'Acme Org' } },
                      roles: ['feature-beta-tester', 'feature-vc-campaign'],
                    },
                  },
                ],
              },
            },
    };
  },
  useSetPlatformRolesMutation: () => [write, { loading: false }],
  usePlatformRoleCandidatesQuery: ({ variables }: { variables: { type: string } }) => ({
    loading: false,
    data: {
      actors: {
        pageInfo: { hasNextPage: false },
        edges: [
          {
            node:
              variables.type === 'user'
                ? { id: 'u2', actorType: 'user', about: { displayName: 'Bob' }, email: 'bob@x.io' }
                : { id: 'o2', actorType: 'organization', about: { displayName: 'Beta Org' } },
          },
        ],
      },
    },
  }),
}));

const assignPlatformRoleToUser = vi.fn();
const removePlatformRoleFromUser = vi.fn();
const assignPlatformRoleToOrganization = vi.fn();
const removePlatformRoleFromOrganization = vi.fn();

// The per-role mutations go out without the legacy role-set read (server-go does not serve PlatformRoleSet).
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useAssignPlatformRoleToUserMutation: () => [assignPlatformRoleToUser, { loading: false }],
  useRemovePlatformRoleFromUserMutation: () => [removePlatformRoleFromUser, { loading: false }],
  useAssignPlatformRoleToOrganizationMutation: () => [assignPlatformRoleToOrganization, { loading: false }],
  useRemovePlatformRoleFromOrganizationMutation: () => [removePlatformRoleFromOrganization, { loading: false }],
}));

beforeEach(() => {
  vi.clearAllMocks();
  mockPathname = `/admin/authorization/roles/${RoleName.PlatformRolesAdmin}`;
  mockMyPrivileges = [
    AuthorizationPrivilege.Read,
    ...bothRoleFamilies,
    AuthorizationPrivilege.PlatformRolesAssign,
    AuthorizationPrivilege.FeatureRoleAssign,
  ];
  mockLoadingPrivileges = false;
  mockHoldersUnavailable = false;
});

describe('CrdAdminGlobalRolesPage', () => {
  test('offers all fourteen target roles as selectable tabs for a Platform Roles Admin', () => {
    render(<CrdAdminGlobalRolesPage />);
    const nav = screen.getByRole('navigation');
    expect(within(nav).getAllByRole('button')).toHaveLength(14);
    for (const role of RELEVANT_ROLES.Platform) {
      expect(within(nav).getByRole('button', { name: `roles.${roleLabelKeys[role]}` })).toBeInTheDocument();
    }
  });

  test('every offered role renders its label and description when selected', () => {
    for (const role of RELEVANT_ROLES.Platform) {
      mockPathname = `/admin/authorization/roles/${role}`;
      const { unmount } = render(<CrdAdminGlobalRolesPage />);
      const nav = screen.getByRole('navigation');
      expect(within(nav).getByRole('button', { name: `roles.${roleLabelKeys[role]}` })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      expect(screen.getByText(`roleDescriptions.${roleLabelKeys[role]}`)).toBeInTheDocument();
      unmount();
    }
  });

  test('renders the Platform Operations Admin label and its role description when selected', () => {
    mockPathname = `/admin/authorization/roles/${RoleName.PlatformOperationsAdmin}`;
    render(<CrdAdminGlobalRolesPage />);
    const nav = screen.getByRole('navigation');
    const tab = within(nav).getByRole('button', { name: 'roles.PLATFORM_OPERATIONS_ADMIN' });
    expect(tab).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('roleDescriptions.PLATFORM_OPERATIONS_ADMIN')).toBeInTheDocument();
  });

  test('lists the current members and available users for the selected role', () => {
    render(<CrdAdminGlobalRolesPage />);
    expect(screen.getByText('Alice (alice@x.io)')).toBeInTheDocument();
    expect(screen.getByText('Bob (bob@x.io)')).toBeInTheDocument();
  });

  test('selecting a role navigates to its URL', async () => {
    render(<CrdAdminGlobalRolesPage />);
    const nav = screen.getByRole('navigation');
    await userEvent.click(within(nav).getByRole('button', { name: 'roles.PLATFORM_CONTENT_FULL_ACCESS' }));
    expect(navigateMock).toHaveBeenCalledWith(`/admin/authorization/roles/${RoleName.PlatformContentFullAccess}`);
  });

  test('adding an available user assigns the selected role', async () => {
    render(<CrdAdminGlobalRolesPage />);
    await userEvent.click(screen.getByRole('button', { name: 'roleMembers.add' }));
    expect(write).toHaveBeenCalledWith({ variables: { actor: 'u2', roles: ['roles-admin'] } });
  });

  test('removing a member (after confirm) revokes the selected role', async () => {
    render(<CrdAdminGlobalRolesPage />);
    await userEvent.click(screen.getByRole('button', { name: 'roleMembers.remove' }));
    const dialog = screen.getByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'roleMembers.remove' }));
    expect(write).toHaveBeenCalledWith({ variables: { actor: 'u1', roles: ['feature-vc-campaign'] } });
  });

  test('filtering current members narrows the list client-side without refetching', async () => {
    render(<CrdAdminGlobalRolesPage />);
    expect(screen.getByText('Alice (alice@x.io)')).toBeInTheDocument();

    const filter = screen.getByPlaceholderText('roleMembers.filterMembersPlaceholder');
    await userEvent.type(filter, 'ali');
    expect(screen.getByText('Alice (alice@x.io)')).toBeInTheDocument(); // matches name

    await userEvent.clear(filter);
    await userEvent.type(filter, 'zzz');
    expect(screen.queryByText('Alice (alice@x.io)')).toBeNull(); // filtered out
    expect(screen.getByText('roleMembers.noResults')).toBeInTheDocument();
  });

  // T008 [US2]: the assigner filter (FR-012) — no reimplementation of any
  // server rule, just the offer/deny split driven by `myPrivileges`.
  describe('assigner-capability filter (FR-012)', () => {
    test('a holder of only FEATURE_ROLE_ASSIGN is offered exactly the 4 Feature roles', () => {
      mockMyPrivileges = [AuthorizationPrivilege.FeatureRoleAssign];
      mockPathname = `/admin/authorization/roles/${RoleName.FeatureBetaTester}`;
      render(<CrdAdminGlobalRolesPage />);
      const nav = screen.getByRole('navigation');
      const buttons = within(nav).getAllByRole('button');
      expect(buttons).toHaveLength(4);
      expect(within(nav).getByRole('button', { name: 'roles.FEATURE_BETA_TESTER' })).toBeInTheDocument();
      expect(within(nav).getByRole('button', { name: 'roles.FEATURE_VIRTUAL_ASSISTANT' })).toBeInTheDocument();
      expect(within(nav).getByRole('button', { name: 'roles.FEATURE_ORGANIZATION_CREATOR' })).toBeInTheDocument();
      expect(within(nav).getByRole('button', { name: 'roles.FEATURE_VC_CAMPAIGN' })).toBeInTheDocument();
      expect(within(nav).queryByRole('button', { name: 'roles.PLATFORM_ROLES_ADMIN' })).toBeNull();
    });

    test('a holder of PLATFORM_ROLES_ASSIGN and FEATURE_ROLE_ASSIGN (Platform Roles Admin) is offered all 14 roles', () => {
      mockMyPrivileges = [AuthorizationPrivilege.PlatformRolesAssign, AuthorizationPrivilege.FeatureRoleAssign];
      render(<CrdAdminGlobalRolesPage />);
      const nav = screen.getByRole('navigation');
      expect(within(nav).getAllByRole('button')).toHaveLength(14);
    });

    // corr-client-web-8: a bare PLATFORM_ROLES_ASSIGN holder (the legacy
    // `global-admin` credential) does NOT hold FEATURE_ROLE_ASSIGN server-side —
    // it must be offered only the 10 `Platform …` roles, never the 3 `Feature …`
    // roles the server would reject on assign/revoke.
    test('a bare holder of PLATFORM_ROLES_ASSIGN (legacy global-admin) is offered only the 10 platform admin roles', () => {
      mockMyPrivileges = [AuthorizationPrivilege.PlatformRolesAssign];
      render(<CrdAdminGlobalRolesPage />);
      const nav = screen.getByRole('navigation');
      const buttons = within(nav).getAllByRole('button');
      expect(buttons).toHaveLength(10);
      expect(within(nav).queryByRole('button', { name: 'roles.FEATURE_BETA_TESTER' })).toBeNull();
      expect(within(nav).queryByRole('button', { name: 'roles.FEATURE_VIRTUAL_ASSISTANT' })).toBeNull();
      expect(within(nav).queryByRole('button', { name: 'roles.FEATURE_ORGANIZATION_CREATOR' })).toBeNull();
      expect(within(nav).queryByRole('button', { name: 'roles.FEATURE_VC_CAMPAIGN' })).toBeNull();
    });

    // corr-client-web-3: a holder of neither privilege gets an explicit,
    // translated empty state — not a blank nav indistinguishable from a
    // broken page.
    test('a holder of neither assignment privilege sees an explicit empty state, no nav', () => {
      mockMyPrivileges = [];
      render(<CrdAdminGlobalRolesPage />);
      expect(screen.queryByRole('navigation')).toBeNull();
      expect(screen.getByText('roleMembers.noAssignablePrivilege')).toBeInTheDocument();
    });
  });

  // corr-client-web-3: the loading and empty states must be distinguishable —
  // neither renders an indistinguishable blank panel.
  describe('loading and empty states (corr-client-web-3)', () => {
    test('shows a loading indicator while myPrivileges is still loading, no nav yet', () => {
      mockLoadingPrivileges = true;
      render(<CrdAdminGlobalRolesPage />);
      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.queryByRole('navigation')).toBeNull();
      expect(screen.queryByText('roleMembers.noAssignablePrivilege')).toBeNull();
    });

    test('once loaded, a holder of an assignment privilege sees the nav, not the loading indicator', () => {
      mockLoadingPrivileges = false;
      render(<CrdAdminGlobalRolesPage />);
      expect(screen.queryByRole('status')).toBeNull();
      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });
  });

  // sec-client-web-2: "read denied/unreachable" must not look like "no holders".
  describe('holder read unavailable (sec-client-web-2)', () => {
    test('sends the roster read without the resource READ verdict and shows the server refusal', () => {
      mockMyPrivileges = [...bothRoleFamilies, AuthorizationPrivilege.PlatformRolesAssign];
      mockHoldersUnavailable = true;
      render(<CrdAdminGlobalRolesPage />);
      expect(rosterOptions).toHaveBeenCalledWith(expect.objectContaining({ skip: false }));
      expect(screen.getByRole('alert')).toHaveTextContent('roleMembers.holdersUnavailable');
      expect(screen.getByRole('button', { name: 'roleMembers.add' })).toHaveAttribute('aria-disabled', 'true');
    });

    test('renders an explicit unavailable message instead of the misleading noMembers state', () => {
      mockHoldersUnavailable = true;
      mockPathname = `/admin/authorization/roles/${RoleName.PlatformAuditReader}`;
      render(<CrdAdminGlobalRolesPage />);
      expect(screen.getByRole('alert')).toHaveTextContent('roleMembers.holdersUnavailable');
      expect(screen.queryByText('roleMembers.noMembers')).toBeNull();
    });

    test('renders the normal noMembers state when the read is not flagged unavailable', () => {
      mockHoldersUnavailable = false;
      mockPathname = `/admin/authorization/roles/${RoleName.PlatformAuditReader}`;
      render(<CrdAdminGlobalRolesPage />);
      expect(screen.getByText('roleMembers.noMembers')).toBeInTheDocument();
      expect(screen.queryByText('roleMembers.holdersUnavailable')).toBeNull();
    });
  });

  // T007a / SC-009: the organization holder-kind section exists only on the
  // 3 `Feature …` roles — never on a `Platform …` role.
  describe('organization holder kind (SC-009)', () => {
    test('shows the organization section for a Feature role', () => {
      mockPathname = `/admin/authorization/roles/${RoleName.FeatureBetaTester}`;
      render(<CrdAdminGlobalRolesPage />);
      expect(screen.getByText('roleMembers.organizations')).toBeInTheDocument();
      expect(screen.getByText('Acme Org')).toBeInTheDocument();
      expect(screen.getByText('Beta Org')).toBeInTheDocument();
    });

    test('hides the organization section for a Platform role', () => {
      mockPathname = `/admin/authorization/roles/${RoleName.PlatformRolesAdmin}`;
      render(<CrdAdminGlobalRolesPage />);
      expect(screen.queryByText('roleMembers.organizations')).toBeNull();
    });
  });

  // Organization holder removal uses the same exact set with all other roles preserved.
  describe('organization holder kind — mutation wiring (qual-clientweb-3)', () => {
    const addOrganization = async () => {
      const addOrganizationsHeading = screen.getByText('roleMembers.addOrganizations');
      const addOrganizationsSection = addOrganizationsHeading.closest('section');
      if (!addOrganizationsSection) throw new Error('organization "add" section not found');
      await userEvent.click(within(addOrganizationsSection).getByRole('button', { name: 'roleMembers.add' }));
    };

    test('adding an available organization writes its role list from the complete roster, never a user mutation', async () => {
      mockPathname = `/admin/authorization/roles/${RoleName.FeatureBetaTester}`;
      render(<CrdAdminGlobalRolesPage />);
      await addOrganization();
      expect(write).toHaveBeenCalledWith({ variables: { actor: 'o2', roles: ['feature-beta-tester'] } });
      expect(refetch).toHaveBeenCalled();
      expect(assignPlatformRoleToUser).not.toHaveBeenCalled();
      expect(assignPlatformRoleToOrganization).not.toHaveBeenCalled();
    });

    test('with a role-family-masked roster, adding an organization calls assignPlatformRoleToOrganization, never the user mutation', async () => {
      mockPathname = `/admin/authorization/roles/${RoleName.FeatureBetaTester}`;
      mockMyPrivileges = [AuthorizationPrivilege.FeatureRoleAssign, AuthorizationPrivilege.FeatureRoleHoldersRead];
      render(<CrdAdminGlobalRolesPage />);
      await addOrganization();
      expect(assignPlatformRoleToOrganization).toHaveBeenCalledWith({
        variables: { contributorId: 'o2', role: RoleName.FeatureBetaTester },
      });
      expect(refetch).toHaveBeenCalled();
      expect(assignPlatformRoleToUser).not.toHaveBeenCalled();
      expect(write).not.toHaveBeenCalled();
    });

    test('removing an organization (after confirm) calls removePlatformRoleFromOrganization, never the user mutation', async () => {
      mockPathname = `/admin/authorization/roles/${RoleName.FeatureBetaTester}`;
      render(<CrdAdminGlobalRolesPage />);
      // FEATURE_BETA_TESTER has no mocked user holders, so the sole "remove"
      // button rendered in this scenario belongs to the organization column.
      await userEvent.click(screen.getByRole('button', { name: 'roleMembers.remove' }));
      const dialog = screen.getByRole('alertdialog');
      // Organization removals use the distinct `removeOrganization` confirm
      // label (RoleMembersEditor.tsx:~254) — pinning it here also guards
      // that the confirm dialog's holder-kind discrimination stays wired.
      await userEvent.click(within(dialog).getByRole('button', { name: 'roleMembers.removeOrganization' }));
      expect(write).toHaveBeenCalledWith({ variables: { actor: 'o1', roles: ['feature-vc-campaign'] } });
    });
  });

  // qual-clientweb-2: FR-012's verbatim server-rejection surfacing (T007) had
  // no coverage at any level — pin the exact wiring: a rejected mutation sets
  // the inline error, and `extractErrorMessage` prefers `graphQLErrors[0].message`.
  describe('assignment rejection surfacing (qual-clientweb-2)', () => {
    test('renders the exact server rejection message on a rejected grant', async () => {
      write.mockRejectedValueOnce(
        new ApolloError({ graphQLErrors: [{ message: 'Assigner capability: you may not grant this role.' }] })
      );
      render(<CrdAdminGlobalRolesPage />);
      await userEvent.click(screen.getByRole('button', { name: 'roleMembers.add' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Assigner capability: you may not grant this role.');
    });

    test('renders the exact server rejection message on a rejected revoke', async () => {
      write.mockRejectedValueOnce(
        new ApolloError({ graphQLErrors: [{ message: 'Last Roles Admin: cannot remove the final holder.' }] })
      );
      render(<CrdAdminGlobalRolesPage />);
      await userEvent.click(screen.getByRole('button', { name: 'roleMembers.remove' }));
      const dialog = screen.getByRole('alertdialog');
      await userEvent.click(within(dialog).getByRole('button', { name: 'roleMembers.remove' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Last Roles Admin: cannot remove the final holder.');
    });
  });

  // 027-platform-role-redesign (T013, Slice B): the legacy-platform-roles panel
  // suite is deleted with the panel.
  //
  // It covered the sec-client-web-1 incident-response surface for the additive
  // window — revoke-only, gated on plain READ + GRANT rather than the assignment
  // privilege (sec-client-web-4/spec-clientweb-3), because the server's legacy
  // revoke branch honoured a resolver-local `[GLOBAL_ADMIN]` policy and would have
  // rejected a bare Platform Roles Admin's click. Server pin, roles and panel are
  // all gone. The FR-032 property it also guarded — a denied holder-list read must
  // not degrade the OTHER family's list — is still covered by the
  // `holdersUnavailable` tests above, which is why those were not touched.

  // corr-client-web-7: a legacy holder-list-read privilege (no manage
  // privilege at all) still offers the 14 target roles — read-only.
  describe('read-only target-role view (corr-client-web-7)', () => {
    test('a legacy PlatformAdmin-equivalent holder with no manage privilege gets all 14 roles read-only', () => {
      mockMyPrivileges = [AuthorizationPrivilege.Read, AuthorizationPrivilege.Grant];
      render(<CrdAdminGlobalRolesPage />);
      const nav = screen.getByRole('navigation');
      expect(within(nav).getAllByRole('button')).toHaveLength(14);
      expect(screen.getByText('roleMembers.readOnlyNotice')).toBeInTheDocument();
      expect(screen.queryByText('roleMembers.noAssignablePrivilege')).toBeNull();
      // Current holder still renders …
      expect(screen.getByText('Alice (alice@x.io)')).toBeInTheDocument();
      // … but no manage affordance does.
      expect(screen.queryByRole('button', { name: 'roleMembers.remove' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'roleMembers.add' })).toBeNull();
      expect(screen.queryByText('roleMembers.addMembers')).toBeNull();
    });

    test('a PLATFORM_ROLE_HOLDERS_READ-only holder (e.g. a license manager) gets a read-only view too', () => {
      mockMyPrivileges = [
        AuthorizationPrivilege.PlatformRoleHoldersRead,
        AuthorizationPrivilege.FeatureRoleHoldersRead,
      ];
      render(<CrdAdminGlobalRolesPage />);
      expect(within(screen.getByRole('navigation')).getAllByRole('button')).toHaveLength(14);
      expect(screen.getByText('roleMembers.readOnlyNotice')).toBeInTheDocument();
      // No legacy READ + GRANT — no legacy panel for this operator.
      expect(screen.queryByText('roleMembers.legacyRolesHeading')).toBeNull();
    });

    // client-2: PLATFORM_ROLE_HOLDERS_READ alone (no FEATURE_ROLE_HOLDERS_READ)
    // is also an additive admitter for the Feature roles' view-only offer.
    test('a PLATFORM_ROLE_HOLDERS_READ-only holder gets all 14 roles read-only, no add-member button', () => {
      mockMyPrivileges = [AuthorizationPrivilege.PlatformRoleHoldersRead];
      render(<CrdAdminGlobalRolesPage />);
      expect(within(screen.getByRole('navigation')).getAllByRole('button')).toHaveLength(14);
      expect(screen.queryByRole('button', { name: 'roleMembers.add' })).toBeNull();
    });

    test('a holder of PLATFORM_ROLES_ASSIGN never sees the read-only notice (manage mode, unchanged)', () => {
      render(<CrdAdminGlobalRolesPage />);
      expect(screen.queryByText('roleMembers.readOnlyNotice')).toBeNull();
      expect(screen.getByRole('button', { name: 'roleMembers.add' })).toBeInTheDocument();
    });
  });

  // client-15: a URL naming a role the operator isn't offered (typo, stale
  // link, or a role that doesn't exist) must show an explicit not-found
  // state instead of silently falling back to the first offered role.
  describe('unknown role in the URL (client-15)', () => {
    test('shows roles.notFound and no add-member control for a role not in the offered set', () => {
      mockPathname = '/admin/authorization/roles/does-not-exist';
      render(<CrdAdminGlobalRolesPage />);
      expect(screen.getByText('roles.notFound')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'roleMembers.add' })).toBeNull();
      // The role tabs themselves still render.
      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    test('keeps rendering the selected role editor for a known role in the URL', () => {
      mockPathname = `/admin/authorization/roles/${RoleName.PlatformRolesAdmin}`;
      render(<CrdAdminGlobalRolesPage />);
      expect(screen.queryByText('roles.notFound')).toBeNull();
      expect(screen.getByText('Alice (alice@x.io)')).toBeInTheDocument();
    });
  });
  // #9537 (authz admin guard), re-anchored onto the 027 assigner split: the
  // offer-side filter (FR-012) already withholds every role the operator may
  // not manage, so an absent privilege means NO add/remove control at all —
  // never an enabled control the server then refuses. The `GatedAction` gate
  // on the controls that DO render must honour the disjoint tokens
  // (corr-client-web-8): `GRANT_GLOBAL_ADMINS` for a `Platform …` role,
  // `FEATURE_ROLE_ASSIGN` for a `Feature …` role — never one flat token.
  describe('permission gating (#9537)', () => {
    const addButtons = () => screen.getAllByRole('button', { name: 'roleMembers.add' });
    const removeButtons = () => screen.getAllByRole('button', { name: 'roleMembers.remove' });

    // spec FR-002 / SC-007: plain GRANT is not an assigner privilege here.
    test('an operator without an assigner privilege gets no add/remove control and dispatches no mutation', () => {
      mockMyPrivileges = [AuthorizationPrivilege.Grant];
      render(<CrdAdminGlobalRolesPage />);

      expect(screen.queryByRole('button', { name: 'roleMembers.add' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'roleMembers.remove' })).toBeNull();
      expect(screen.getByText('roleMembers.noAssignablePrivilege')).toBeInTheDocument();
      expect(write).not.toHaveBeenCalled();
    });

    test('leaves both controls interactive for a PLATFORM_ROLES_ASSIGN holder on a Platform role', () => {
      mockMyPrivileges = [AuthorizationPrivilege.PlatformRolesAssign];
      render(<CrdAdminGlobalRolesPage />);

      for (const button of [...addButtons(), ...removeButtons()]) {
        expect(button).not.toHaveAttribute('aria-disabled');
        expect(button).not.toBeDisabled();
      }
    });

    test('leaves both controls interactive for a FEATURE_ROLE_ASSIGN-only holder on a Feature role', () => {
      mockMyPrivileges = [AuthorizationPrivilege.FeatureRoleAssign];
      mockPathname = `/admin/authorization/roles/${RoleName.FeatureBetaTester}`;
      render(<CrdAdminGlobalRolesPage />);

      // Both holder kinds render on a Feature role (SC-009): the user and the
      // organization add columns, plus the organization holder's remove.
      for (const button of [...addButtons(), ...removeButtons()]) {
        expect(button).not.toHaveAttribute('aria-disabled');
        expect(button).not.toBeDisabled();
      }
    });

    test('never writes a replacement built from a role list masked by role family', async () => {
      mockMyPrivileges = [
        AuthorizationPrivilege.Read,
        AuthorizationPrivilege.PlatformRolesAssign,
        AuthorizationPrivilege.PlatformRoleHoldersRead,
      ];
      render(<CrdAdminGlobalRolesPage />);
      await userEvent.click(addButtons()[0]);
      expect(write).not.toHaveBeenCalled();
    });

    test('allows a feature edit when the viewer can read both role families', () => {
      mockMyPrivileges = [AuthorizationPrivilege.Read, ...bothRoleFamilies, AuthorizationPrivilege.FeatureRoleAssign];
      mockPathname = `/admin/authorization/roles/${RoleName.FeatureBetaTester}`;
      render(<CrdAdminGlobalRolesPage />);
      for (const button of [...addButtons(), ...removeButtons()]) {
        expect(button).not.toHaveAttribute('aria-disabled');
        expect(button).not.toBeDisabled();
      }
    });

    // spec Edge Case 3 — a completed query that carried no privilege list fails closed
    test('fails closed when privileges are unavailable: no controls, explicit empty state', () => {
      mockMyPrivileges = undefined;
      render(<CrdAdminGlobalRolesPage />);

      expect(screen.queryByRole('button', { name: 'roleMembers.add' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'roleMembers.remove' })).toBeNull();
      expect(screen.getByText('roleMembers.noAssignablePrivilege')).toBeInTheDocument();
    });
  });
});
