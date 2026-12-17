import { renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { RoleName } from '@/core/apollo/generated/graphql-schema';
import { useAdminAccessGuard } from '../useAdminAccessGuard';

vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => currentUserMock(),
}));
const currentUserMock = vi.fn();

/**
 * The viewer's platform privileges (viewer.graphql platformPrivileges) are one set; the fixtures keep
 * legacy's two-policy split, which the set unions. Legacy split the admitting privileges across TWO policies. PLATFORM_ADMIN / PLATFORM_USERS_ADMIN /
 * PLATFORM_CONTENT_FULL_ACCESS are on `platform.authorization`;
 * GRANT_GLOBAL_ADMINS / FEATURE_ROLE_ASSIGN / the holder-read privileges are on
 * `platform.roleSet.authorization` (verified against a running server). A fixture
 * that models only the platform policy makes a guard that reads only that policy
 * look correct — which is exactly how the original defect survived its own test.
 *
 * The guard no longer keeps its own admitting list: it asks `adminSectionAccess`
 * whether the viewer has at least one usable section, which is the same question
 * the nav filter asks. These tests therefore double as the assertion that the two
 * cannot drift apart.
 */
const queryResult = (
  { platform = [], roleSet = [], myRoles = [] }: { platform?: string[]; roleSet?: string[]; myRoles?: string[] },
  loading = false,
  present = true
) => ({
  nativePlatformPrivileges: present ? [...platform, ...roleSet] : undefined,
  platformRoles: present ? myRoles : [],
  loading,
});

const guard = (fixture: Parameters<typeof queryResult>[0], loading?: boolean, present?: boolean) => {
  currentUserMock.mockReturnValue(queryResult(fixture, loading, present));
  return renderHook(() => useAdminAccessGuard()).result.current;
};

describe('useAdminAccessGuard', () => {
  test('the retired PLATFORM_ADMIN catch-all no longer admits anyone (Slice B, T013)', () => {
    const result = guard({ platform: ['PLATFORM_ADMIN'] });
    expect(result.isPlatformAdmin).toBe(false);
    expect(result.loading).toBe(false);
  });

  test('admits Platform Operations Admin — the authorization-policies inspector is its section (Slice B, T074)', () => {
    expect(guard({ platform: ['AUTHORIZATION_RESET', 'PLATFORM_OPERATIONS_ADMIN'] }).isPlatformAdmin).toBe(true);
  });

  // FR-012 regression. PLATFORM_ADMIN is granted only to the legacy global-admin /
  // global-support / global-license-manager credentials, so before this the seeded
  // break-glass Platform Roles Admin — the one assigner FR-013 guarantees exists
  // after deploy — was redirected away from the admin UI it must use to re-grant
  // every role. If this fails, the admin area is unreachable for exactly the
  // operators this feature creates.
  test('admits Platform Roles Admin via PlatformRolesAssign (FR-012)', () => {
    expect(guard({ roleSet: ['PLATFORM_ROLES_ASSIGN'] }).isPlatformAdmin).toBe(true);
  });

  test('admits Platform Users Admin via FeatureRoleAssign (FR-012)', () => {
    expect(guard({ roleSet: ['FEATURE_ROLE_ASSIGN'] }).isPlatformAdmin).toBe(true);
  });

  // Both were previously redirected to /restricted despite the server serving
  // them their sections: Content Full Access owns five `platformAdmin` resource
  // lists (F6's fix), and Audit Reader reads every holder list.
  test('admits Platform Content Full Access, which owns five resource sections', () => {
    expect(guard({ platform: ['PLATFORM_CONTENT_FULL_ACCESS'] }).isPlatformAdmin).toBe(true);
  });

  // R-F.2 (2026-09-16): Support was the one role whose whole job sits behind the
  // shell — organizations, packs, hubs — and the one role the shell turned away.
  test('admits Platform Support via PlatformSupportListsRead (R-F.2)', () => {
    expect(
      guard({
        platform: ['CREATE_ORGANIZATION', 'PLATFORM_FORUM_MANAGE', 'PLATFORM_SUPPORT_LISTS_READ'],
        myRoles: [RoleName.PlatformSupport],
      }).isPlatformAdmin
    ).toBe(true);
  });

  // R-F.3 (2026-09-18): the License Manager reports nothing of its own at
  // platform level (F1); the server's dedicated list read is what admits it.
  test('admits Platform License Manager via PlatformLicensingListsRead (R-F.3)', () => {
    expect(guard({ platform: ['PLATFORM_LICENSING_LISTS_READ'] }).isPlatformAdmin).toBe(true);
  });

  test('admits Platform Audit Reader for its view-only holder lists', () => {
    expect(guard({ platform: ['PLATFORM_AUDIT_READ'], roleSet: ['PLATFORM_ROLE_HOLDERS_READ'] }).isPlatformAdmin).toBe(
      true
    );
  });

  // Finding F1 (live-assertion-run.md). A PLATFORM_RESOURCE_ADMIN holder reports
  // an EMPTY myPrivileges on both platform policies, because TRANSFER_RESOURCE_*
  // is anchored on account policies. Without the role check the operator is
  // redirected off /admin/transfer, the only section it exists to run.
  test('admits Platform Resource Admin by role, holding NO platform-level privilege (F1)', () => {
    expect(guard({ myRoles: [RoleName.PlatformResourceAdmin] }).isPlatformAdmin).toBe(true);
  });

  test('denies an ordinary registered user', () => {
    expect(guard({ platform: ['READ'], roleSet: ['READ'] }).isPlatformAdmin).toBe(false);
  });

  /**
   * The roles with no usable section stay OUT of the shell. Admitting them would
   * open an empty admin area — or, worse, one whose every section 403s. Each of
   * these is a recorded server-side gap; when a gap closes, the fix belongs in
   * `ROLE_ADMIN_SECTIONS` and this expectation flips there, not here.
   */
  test.each([['Feature Beta Tester', { myRoles: [RoleName.FeatureBetaTester] }]])(
    'denies %s — no usable section',
    (_role, fixture) => {
      expect(guard(fixture).isPlatformAdmin).toBe(false);
    }
  );

  // 151-seasonal-logo closed Settings Admin's gap for one setting: the logo section.
  test('admits Platform Settings Admin to the logo section', () => {
    expect(guard({ platform: ['PLATFORM_SETTINGS_ADMIN'] }).isPlatformAdmin).toBe(true);
  });

  test('passes through loading and denies while privileges are unknown', () => {
    const result = guard({}, true, false);
    expect(result.loading).toBe(true);
    expect(result.isPlatformAdmin).toBe(false);
  });

  /**
   * `canChangeUserEmail` is a capability, not admin standing. `adminUserEmailChange`
   * is gated on PLATFORM_USERS_ADMIN at its own resolver, so every other role that
   * reaches the shell must NOT get the Change Email button — finding F8's defect
   * shape (an editor offered to a role that can edit none).
   */
  describe('canChangeUserEmail', () => {
    test('granted to Platform Users Admin', () => {
      expect(guard({ platform: ['PLATFORM_USERS_ADMIN'] }).canChangeUserEmail).toBe(true);
    });

    test('withheld from the retired legacy catch-all (Slice B, T013)', () => {
      expect(guard({ platform: ['PLATFORM_ADMIN'] }).canChangeUserEmail).toBe(false);
    });

    test('withheld from other admin-area roles that cannot perform it', () => {
      expect(guard({ roleSet: ['GRANT_GLOBAL_ADMINS'] }).canChangeUserEmail).toBe(false);
      expect(guard({ platform: ['PLATFORM_CONTENT_FULL_ACCESS'] }).canChangeUserEmail).toBe(false);
    });
  });

  /**
   * `canReadEmailChangeHistory` is a capability, not admin standing. The email
   * change history is read-gated on `PLATFORM_AUDIT_READ` at its own resolver
   * (client-6), so a role that reaches the shell without that privilege — e.g.
   * Platform Users Admin itself — must not see the History button.
   */
  describe('canReadEmailChangeHistory', () => {
    test('withheld from Platform Users Admin, which does not carry PlatformAuditRead', () => {
      expect(guard({ platform: ['PLATFORM_USERS_ADMIN'] }).canReadEmailChangeHistory).toBe(false);
    });

    test('granted to Platform Audit Reader', () => {
      expect(guard({ platform: ['PLATFORM_AUDIT_READ'] }).canReadEmailChangeHistory).toBe(true);
    });
  });

  /**
   * `canCreateOrganization` is a capability, not admin standing (client-7): the
   * "New organization" action is gated on `CREATE_ORGANIZATION` at its own
   * resolver, so a role that reaches the shell without it — e.g. Platform
   * Content Full Access — must not see the button.
   */
  describe('canCreateOrganization', () => {
    test('granted with CreateOrganization', () => {
      expect(guard({ platform: ['CREATE_ORGANIZATION'] }).canCreateOrganization).toBe(true);
    });

    test('withheld without it', () => {
      expect(guard({ platform: ['PLATFORM_CONTENT_FULL_ACCESS'] }).canCreateOrganization).toBe(false);
    });
  });
});
