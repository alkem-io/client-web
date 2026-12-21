import { renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { RoleName } from '@/core/apollo/generated/graphql-schema';
import { ROLE_ADMIN_SECTIONS } from '../adminSectionAccess';
import { useVisibleAdminSections } from '../useVisibleAdminSections';

/**
 * Found live 2026-08-05: a real `platform-roles-admin` holder reached the admin
 * area (correctly) and was shown all nine sections, eight of which they cannot
 * operate — and was landed on `spaces` by the fixed index redirect.
 *
 * The privileges below mirror what a running server actually reports, verified
 * against the stored credential rules and re-measured per role in
 * `live-assertion-run.md` (§Observed privilege contract): the assignment
 * privileges are on the platform ROLE SET, not on the platform entity.
 */
const currentUserMock = vi.fn();
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => currentUserMock(),
}));

const arrange = ({
  platform = [],
  roleSet = [],
  myRoles = [],
}: {
  platform?: string[];
  roleSet?: string[];
  myRoles?: string[];
}) => {
  currentUserMock.mockReturnValue({
    nativePlatformPrivileges: [...platform, ...roleSet],
    platformRoles: myRoles,
    loading: false,
  });
  return renderHook(() => useVisibleAdminSections()).result.current.sections.map(s => s.id);
};

describe('useVisibleAdminSections', () => {
  test('the retired PLATFORM_ADMIN catch-all admits no section (Slice B, T013)', () => {
    expect(arrange({ platform: ['PLATFORM_ADMIN'] })).toEqual([]);
  });

  test('Platform Operations Admin — the authorization-policies inspector its server gate now admits (Slice B, T074)', () => {
    expect(
      arrange({
        platform: ['AUTHORIZATION_RESET', 'PLATFORM_OPERATIONS_ADMIN'],
        myRoles: [RoleName.PlatformOperationsAdmin],
      })
    ).toEqual(['authorization-policies']);
  });

  test('a user with no admin privileges sees no sections', () => {
    expect(arrange({})).toEqual([]);
  });

  test('reports loading so the index redirect does not land on a stale default', () => {
    currentUserMock.mockReturnValue({ nativePlatformPrivileges: undefined, platformRoles: [], loading: true });

    expect(renderHook(() => useVisibleAdminSections()).result.current.loading).toBe(true);
  });

  /**
   * One case per role, and the privilege fixtures are copied verbatim from the
   * live run's observed contract — NOT from `privilege.grants.ts`, which is
   * right about the two policies but silent about which roles report nothing at
   * platform level. A fixture that invents a privilege the server never returns
   * tests a server that does not exist, which is how finding F1 survived.
   */
  describe('per role', () => {
    test('Platform Roles Admin — assignment only', () => {
      expect(
        arrange({
          platform: ['SET_SERVICE_PROFILE'],
          roleSet: ['PLATFORM_ROLES_ASSIGN', 'FEATURE_ROLE_ASSIGN', 'PLATFORM_ROLE_HOLDERS_READ'],
          myRoles: [RoleName.PlatformRolesAdmin],
        })
      ).toEqual(['authorization']);
    });

    test('Platform Users Admin — the user records it owns, plus the Feature half of role assignment', () => {
      expect(
        arrange({
          platform: ['PLATFORM_USERS_ADMIN'],
          roleSet: ['FEATURE_ROLE_ASSIGN', 'FEATURE_ROLE_HOLDERS_READ'],
          myRoles: [RoleName.PlatformUsersAdmin],
        }).sort()
      ).toEqual(['authorization', 'users']);
    });

    // The five `platformAdmin` resource lists that admit PLATFORM_CONTENT_FULL_ACCESS
    // server-side. `organizations` is the design's one named, accepted exception
    // (this role reaches deleteOrganization through the owner branch); before
    // this it was mapped to PLATFORM_SUPPORT_ORG_RESOURCES only, so the role
    // that CAN load the list was the one role not offered it.
    test('Platform Content Full Access — every resource list the server lets it load', () => {
      expect(
        arrange({
          platform: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'PLATFORM_CONTENT_FULL_ACCESS'],
          roleSet: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'PLATFORM_CONTENT_FULL_ACCESS'],
          myRoles: [RoleName.PlatformContentFullAccess],
        }).sort()
      ).toEqual(['innovation-hubs', 'innovation-packs', 'organizations', 'spaces', 'virtual-contributors']);
    });

    // Finding F1: verified live, this role reports an EMPTY myPrivileges on BOTH
    // platform policies — TRANSFER_RESOURCE_* is anchored on account policies.
    // The fixture carries no privileges at all because that is what the running
    // server returns; the role name is the only signal available.
    test('Platform Resource Admin — transfer, by role, with no privileges at all (F1)', () => {
      expect(arrange({ myRoles: [RoleName.PlatformResourceAdmin] })).toEqual(['transfer']);
    });

    // Read-only oversight. `CrdAdminGlobalRolesPage` already collapses to
    // `getViewOnlyPlatformRoles` when no manage privilege is present, so this
    // lands on holders-visible / no-add-remove rather than on dead buttons.
    // R-F.2 (2026-09-16, research D29). Support's owning privileges are anchored
    // on the organization/account trees, so at platform level it reported only
    // CREATE_ORGANIZATION + PLATFORM_FORUM_MANAGE and could not load a single
    // list — the customer-facing admin role landed on /restricted. The server
    // now grants it PLATFORM_SUPPORT_LISTS_READ on the platform policy, admitted
    // by exactly the three lists whose rows it acts on.
    test('Platform Support — the three lists it services, and nothing else', () => {
      expect(
        arrange({
          platform: ['CREATE_ORGANIZATION', 'PLATFORM_FORUM_MANAGE', 'PLATFORM_SUPPORT_LISTS_READ'],
          roleSet: ['PLATFORM_FORUM_MANAGE'],
          myRoles: [RoleName.PlatformSupport],
        }).sort()
      ).toEqual(['innovation-hubs', 'innovation-packs', 'organizations']);
    });

    // This pins the privilege's reach on its own, so a future section (spaces,
    // users, …) cannot ride in on it by accident.
    test('PLATFORM_SUPPORT_LISTS_READ alone admits exactly the three Support lists', () => {
      expect(arrange({ platform: ['PLATFORM_SUPPORT_LISTS_READ'] }).sort()).toEqual([
        'innovation-hubs',
        'innovation-packs',
        'organizations',
      ]);
    });

    // R-F.3 (2026-09-18, licensing-section-design.md). The role's own privileges
    // are anchored @account/@space/@licensing-framework and never appear at
    // platform level (F1); the server now grants it a platform-level list read
    // that admits exactly the tenth section.
    test('Platform License Manager — its own licensing section, nothing else', () => {
      expect(
        arrange({
          platform: ['PLATFORM_LICENSING_LISTS_READ'],
          myRoles: [RoleName.PlatformLicenseManager],
        })
      ).toEqual(['licensing']);
    });

    test('PLATFORM_LICENSING_LISTS_READ alone admits exactly the licensing section', () => {
      expect(arrange({ platform: ['PLATFORM_LICENSING_LISTS_READ'] })).toEqual(['licensing']);
    });

    test('Platform Settings Admin — defines plans but does not get the licensing section', () => {
      expect(arrange({ platform: ['PLATFORM_SETTINGS_ADMIN'], myRoles: [RoleName.PlatformSettingsAdmin] })).toEqual([
        'logo',
      ]);
    });

    // 151-seasonal-logo: the top-bar logo is a platform setting, written under PLATFORM_SETTINGS_ADMIN.
    test('PLATFORM_SETTINGS_ADMIN alone admits exactly the logo section', () => {
      expect(arrange({ platform: ['PLATFORM_SETTINGS_ADMIN'] })).toEqual(['logo']);
    });

    test('Platform Support without the settings privilege does not get the logo section', () => {
      expect(
        arrange({
          platform: ['CREATE_ORGANIZATION', 'PLATFORM_FORUM_MANAGE', 'PLATFORM_SUPPORT_LISTS_READ'],
          roleSet: ['PLATFORM_FORUM_MANAGE'],
          myRoles: [RoleName.PlatformSupport],
        })
      ).toEqual(['organizations', 'innovation-packs', 'innovation-hubs']);
    });

    test('Platform Audit Reader — the holder lists, view-only', () => {
      expect(
        arrange({
          platform: ['PLATFORM_AUDIT_READ'],
          roleSet: ['PLATFORM_ROLE_HOLDERS_READ'],
          myRoles: [RoleName.PlatformAuditReader],
        })
      ).toEqual(['authorization']);
    });

    /**
     * The roles with NO usable section. Each is a recorded SERVER-side gap, and
     * every one of these fixtures is the role's real observed privilege set —
     * so if a server change later opens one of these lists, this test fails and
     * points at the role whose matrix entry is now stale. That is the intent:
     * an empty entry must be revisited, not preserved.
     *
     * Beta Tester reports nothing at platform level at all (F1). (Settings Admin
     * left this table with the logo section — 151; Support on 2026-09-16 — R-F.2;
     * License Manager on 2026-09-18 — R-F.3; Operations Admin at Slice B — T074
     * re-gated the inspector queries onto its own privilege. All three positive
     * cases are above.)
     */
    test.each([
      ['Platform Spaces Reader', { myRoles: [RoleName.PlatformSpacesReader] }],
      ['Feature Beta Tester', { myRoles: [RoleName.FeatureBetaTester] }],
      [
        'Feature Virtual Assistant',
        { platform: ['ACCESS_VIRTUAL_ASSISTANT'], myRoles: [RoleName.FeatureVirtualAssistant] },
      ],
      [
        'Feature Organization Creator',
        { platform: ['CREATE_ORGANIZATION'], myRoles: [RoleName.FeatureOrganizationCreator] },
      ],
      ['Feature VC Campaign', { myRoles: [RoleName.FeatureVcCampaign] }],
    ])('%s sees no section (recorded gap)', (_role, fixture) => {
      expect(arrange(fixture)).toEqual([]);
    });
  });

  // The former default was "an unmapped section stays visible". With one
  // all-powerful role that was harmless; with narrow roles it made every future
  // section visible to every admitted role, and it is what put the
  // authorization-policies inspector in front of roles that cannot load it.
  test('a section nobody is mapped to is hidden, not shown by default', () => {
    expect(arrange({ platform: ['PLATFORM_USERS_ADMIN'], roleSet: ['FEATURE_ROLE_ASSIGN'] })).not.toContain(
      'authorization-policies'
    );
  });

  test('the assignment privileges are read from the ROLE SET, not the platform', () => {
    // The exact defect class that hid the nav entry: reading only the platform
    // policy makes every one of the thirteen roles look unprivileged.
    expect(arrange({ platform: ['PLATFORM_ROLES_ASSIGN'], roleSet: [] })).toEqual(['authorization']);
    expect(arrange({ platform: [], roleSet: ['PLATFORM_ROLES_ASSIGN'] })).toEqual(['authorization']);
  });

  // The privilege path must survive the role path existing: a legacy holder
  // whose transfer reach comes from an account-anchored grant still sees it.
  test('the transfer privilege mapping still admits without the role', () => {
    expect(arrange({ platform: ['TRANSFER_RESOURCE_ACCEPT'] })).toEqual(['transfer']);
  });

  // Roles are additive on the admin page: a holder of several roles sees the
  // UNION of their sections. Operator requirement (2026-09-18) — pinned so a
  // future resolver change cannot turn the union into a first-match.
  describe('multiple roles add up', () => {
    test('License Manager + Users Admin — users, authorization AND licensing', () => {
      expect(
        arrange({
          platform: ['PLATFORM_LICENSING_LISTS_READ', 'PLATFORM_USERS_ADMIN'],
          roleSet: ['FEATURE_ROLE_ASSIGN', 'FEATURE_ROLE_HOLDERS_READ'],
          myRoles: [RoleName.PlatformLicenseManager, RoleName.PlatformUsersAdmin],
        }).sort()
      ).toEqual(['authorization', 'licensing', 'users']);
    });

    test('Support + Users Admin — the union of both section sets', () => {
      expect(
        arrange({
          platform: ['PLATFORM_SUPPORT_LISTS_READ', 'PLATFORM_USERS_ADMIN'],
          roleSet: ['FEATURE_ROLE_ASSIGN', 'FEATURE_ROLE_HOLDERS_READ'],
          myRoles: [RoleName.PlatformSupport, RoleName.PlatformUsersAdmin],
        }).sort()
      ).toEqual(['authorization', 'innovation-hubs', 'innovation-packs', 'organizations', 'users']);
    });

    test('a second role never removes a section the first one granted', () => {
      const alone = arrange({ platform: ['PLATFORM_USERS_ADMIN'], myRoles: [RoleName.PlatformUsersAdmin] });
      const paired = arrange({
        platform: ['PLATFORM_USERS_ADMIN', 'PLATFORM_LICENSING_LISTS_READ'],
        myRoles: [RoleName.PlatformUsersAdmin, RoleName.PlatformLicenseManager],
      });
      for (const id of alone) expect(paired).toContain(id);
    });
  });

  test('every one of the fourteen roles has an answer, empty or not', () => {
    expect(Object.keys(ROLE_ADMIN_SECTIONS)).toHaveLength(14);
  });
});
