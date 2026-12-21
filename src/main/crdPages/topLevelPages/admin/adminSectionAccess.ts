import { AuthorizationPrivilege, RoleName } from '@/core/apollo/generated/graphql-schema';
import { ADMIN_SECTIONS, type AdminSectionDescriptor, type AdminSectionId } from './adminSections';

/**
 * Which admin sections each of the thirteen global roles can actually USE.
 *
 * 027-platform-role-redesign decomposed `global-admin` into thirteen
 * single-purpose roles. The admin console's nine sections were built for the
 * one role that could use all nine, so "who sees what" had no answer — and the
 * two places that guessed at one (the area guard in `NonPlatformAdminRedirect`
 * and the nav filter in `useVisibleAdminSections`) guessed DIFFERENTLY, which
 * is how a role ends up admitted to a shell with no usable section, or granted
 * a nav entry the route guard then redirects it away from.
 *
 * This file is the single answer both of them read.
 *
 * ---------------------------------------------------------------------------
 * DERIVED FROM THE SERVER'S OWN READ GATES, NOT FROM WHAT A ROLE IS "ABOUT".
 * ---------------------------------------------------------------------------
 *
 * A section is listed for a role only when the role can load that section's
 * OWN list query. Anything else produces a nav entry leading to a page that
 * renders an authorization error — strictly worse than not offering it. The
 * gates, read off `platform.admin.resolver.fields.ts` (`grantAnyOrFail`) and
 * `lookup.resolver.fields.ts`:
 *
 *   platformAdmin.spaces / virtualContributors / accounts
 *                                   -> PLATFORM_CONTENT_FULL_ACCESS
 *   platformAdmin.organizations / innovationPacks / innovationHubs
 *                                   -> PLATFORM_CONTENT_FULL_ACCESS
 *                                      | PLATFORM_SUPPORT_LISTS_READ   (R-F.2, 2026-09-16)
 *   platformAdmin.users / identity  -> PLATFORM_USERS_ADMIN
 *   lookup.authorizationPolicy      -> PLATFORM_OPERATIONS_ADMIN  (Slice B, T074)
 *   lookup.authorizationPrivilegesForUser -> PLATFORM_OPERATIONS_ADMIN
 *   platform.roleSet holder lists   -> PLATFORM_ROLE_HOLDERS_READ |
 *                                      FEATURE_ROLE_HOLDERS_READ | READ
 *   /admin/transfer                 -> account- and space-anchored, see below
 *
 * The empty entries below are therefore NOT oversights; each is a recorded
 * gap, and every one of them is a SERVER-side gap that no client change can
 * close. Widening a client guard past what the API authorizes only moves the
 * failure from the nav to the page body.
 */

/** The fourteen roles this feature introduces. Deliberately a closed union: a
 * `Record` over it forces every future role to be answered here rather than
 * silently defaulting to "sees nothing" (or, worse, "sees everything"). */
export type PlatformRoleNames =
  | RoleName.PlatformRolesAdmin
  | RoleName.PlatformContentFullAccess
  | RoleName.PlatformResourceAdmin
  | RoleName.PlatformSettingsAdmin
  | RoleName.PlatformOperationsAdmin
  | RoleName.PlatformUsersAdmin
  | RoleName.PlatformSupport
  | RoleName.PlatformLicenseManager
  | RoleName.PlatformSpacesReader
  | RoleName.PlatformAuditReader
  | RoleName.FeatureBetaTester
  | RoleName.FeatureVirtualAssistant
  | RoleName.FeatureOrganizationCreator
  | RoleName.FeatureVcCampaign;

export const ROLE_ADMIN_SECTIONS: Record<PlatformRoleNames, readonly AdminSectionId[]> = {
  // Assigns all thirteen roles and reads every holder list — the sole re-grant
  // path FR-012 depends on. Holds no content, no settings, no user records, so
  // this is the one section and deliberately so.
  [RoleName.PlatformRolesAdmin]: ['authorization'],

  // The six `platformAdmin` resource lists all admit PLATFORM_CONTENT_FULL_ACCESS
  // (widened server-side closing finding F6). `organizations` belongs here for
  // the reason the role guide records as the design's one named, accepted
  // exception: this role reaches `deleteOrganization` through the ordinary
  // owner branch. `virtual-contributors` is a read-only list, which this role
  // reads everywhere by definition.
  [RoleName.PlatformContentFullAccess]: [
    'spaces',
    'organizations',
    'innovation-packs',
    'innovation-hubs',
    'virtual-contributors',
  ],

  // Finding F1: this role reports NO privilege on either platform-level policy
  // — `TRANSFER_RESOURCE_*` is anchored on account policies and
  // `MOVE_CONTRIBUTION` on space policies. It is admitted by role name, which
  // is why the role matrix (not the privilege map) has to be the primary input.
  [RoleName.PlatformResourceAdmin]: ['transfer'],

  // The account lifecycle + the PII needed to service it. `authorization`
  // because it assigns the three `Feature …` roles and reads their holder
  // lists (FEATURE_ROLE_ASSIGN / FEATURE_ROLE_HOLDERS_READ); the page already
  // filters the offered roles down to that half by itself.
  [RoleName.PlatformUsersAdmin]: ['users', 'authorization'],

  // Reads every holder list (PLATFORM_ROLE_HOLDERS_READ) and nothing else.
  // `CrdAdminGlobalRolesPage` already renders exactly this case: no manage
  // privilege collapses it to `getViewOnlyPlatformRoles`, i.e. holders visible,
  // no add/remove controls. Consistent with the role's whole purpose — it
  // performs no administrative action, it reviews the ones others performed.
  [RoleName.PlatformAuditReader]: ['authorization'],

  // The customer-facing admin role: the organization lifecycle (A6) and
  // org-owned pack/hub edits (A7). Until 2026-09-16 this was `[]` — a recorded
  // server gap (F6's other half): its owning privileges are anchored on the
  // organization/account policies, so the platform policy the three lists
  // check had nothing of Support's. Closed by `PLATFORM_SUPPORT_LISTS_READ`
  // (research D29), a platform-level READ the server now grants Support and
  // admits on exactly these three lists. Gating them on CREATE_ORGANIZATION
  // was rejected — it would also admit Feature Organization Creator and
  // beta-tester. Each row's edit/delete still meets its own server gate.
  [RoleName.PlatformSupport]: ['organizations', 'innovation-packs', 'innovation-hubs'],

  // The top-bar logo (151-seasonal-logo) is the one platform setting with a
  // CRD section; its write is the settings attribute this role's privilege
  // admits. Integrations, notification config and license-plan DEFINITION still
  // have no CRD section (GAP, product).
  [RoleName.PlatformSettingsAdmin]: ['logo'],

  // The `authorization-policies` section is a read-only INSPECTOR whose two
  // queries (`lookup.authorizationPolicy`, `lookup.authorizationPrivilegesForUser`)
  // were gated on the legacy PLATFORM_ADMIN catch-all through Slice A (a
  // recorded server gap). Slice B (server T074) re-gated both onto
  // PLATFORM_OPERATIONS_ADMIN — reading authorization state is the diagnostic
  // twin of the authorization RESET this role owns — so the section is now
  // loadable by exactly this role.
  [RoleName.PlatformOperationsAdmin]: ['authorization-policies'],

  // CLOSED 2026-09-18 (R-F.3, licensing-section-design.md). Its own privileges
  // (ACCOUNT_LICENSE_MANAGE @account/@space, GRANT @licensing-framework) are
  // invisible at platform level (F1), and its surfaces — space visibility and
  // the plan dialogs — sat inside lists it could not load. The server now
  // grants it PLATFORM_LICENSING_LISTS_READ, a platform-level READ admitted by
  // the spaces/organizations/users lists, and the client gives it a section of
  // its own composing exactly those controls. Admitted by PRIVILEGE (below),
  // not by the role-name hatch — this is the one role for which F1 is closed.
  [RoleName.PlatformLicenseManager]: ['licensing'],

  // Not for humans — a grant to a non-service account is refused outright
  // (rule `spaces-reader-service-account`). Integrations do not use a browser.
  [RoleName.PlatformSpacesReader]: [],

  // Capability roles, not administrative ones. They gate feature exposure and
  // organization creation in the ordinary product UI; none of them administers
  // the platform, so none belongs in the admin shell.
  [RoleName.FeatureBetaTester]: [],
  [RoleName.FeatureVirtualAssistant]: [],
  [RoleName.FeatureOrganizationCreator]: [],
  // Successor of the legacy `PLATFORM_VC_CAMPAIGN`: gates the dashboard VC
  // campaign banner (plus a trial entitlement written server-side on grant).
  // A capability, not administration — same disposition as the three above.
  [RoleName.FeatureVcCampaign]: [],
};

/** `ROLE_ADMIN_SECTIONS` inverted. Derived, never hand-maintained — the two
 * directions cannot disagree if only one of them is written. */
export const SECTION_ADMITTING_ROLES: Partial<Record<AdminSectionId, RoleName[]>> = Object.entries(
  ROLE_ADMIN_SECTIONS
).reduce<Partial<Record<AdminSectionId, RoleName[]>>>((acc, [role, sections]) => {
  for (const section of sections) {
    (acc[section] ??= []).push(role as RoleName);
  }
  return acc;
}, {});

/**
 * The same admissions expressed as privileges, unioned with (never instead of)
 * the role matrix above.
 *
 * Why this exists alongside the roles: subsumption — a privilege granted to a
 * role by some future rule admits its holder here without this file needing to
 * know the rule exists. (Through Slice A it also carried the legacy catch-all
 * holders; Slice B retired PLATFORM_ADMIN and the legacy roles with it.)
 *
 * Every entry is a privilege the server ACTUALLY checks for that section's list
 * query, and one the platform-level query actually returns. Privileges that are
 * anchored elsewhere (PLATFORM_SUPPORT_ORG_RESOURCES @account/@organization,
 * TRANSFER_RESOURCE_* @account, ACCOUNT_LICENSE_MANAGE @account) are NOT listed:
 * a mapping that can never fire reads as coverage while providing none, which is
 * exactly what hid finding F1 for as long as it did.
 */
export const SECTION_ADMITTING_PRIVILEGES: Partial<Record<AdminSectionId, AuthorizationPrivilege[]>> = {
  // `platformAdmin.{spaces,organizations,innovationPacks,innovationHubs,virtualContributors}`.
  spaces: [AuthorizationPrivilege.PlatformContentFullAccess],
  'virtual-contributors': [AuthorizationPrivilege.PlatformContentFullAccess],
  // The three lists Platform Support services also admit its own platform-level
  // list read (R-F.2, 2026-09-16) — checked by the server on exactly these three.
  organizations: [AuthorizationPrivilege.PlatformContentFullAccess, AuthorizationPrivilege.PlatformSupportListsRead],
  'innovation-packs': [
    AuthorizationPrivilege.PlatformContentFullAccess,
    AuthorizationPrivilege.PlatformSupportListsRead,
  ],
  'innovation-hubs': [
    AuthorizationPrivilege.PlatformContentFullAccess,
    AuthorizationPrivilege.PlatformSupportListsRead,
  ],
  // `platformAdmin.users` + `platformAdmin.identity`.
  users: [AuthorizationPrivilege.PlatformUsersAdmin],
  // Assigners AND the two holder-list readers — the Audit Reader's view-only
  // path through this page is a read privilege, not an assignment one.
  authorization: [
    AuthorizationPrivilege.PlatformRolesAssign,
    AuthorizationPrivilege.FeatureRoleAssign,
    AuthorizationPrivilege.PlatformRoleHoldersRead,
    AuthorizationPrivilege.FeatureRoleHoldersRead,
  ],
  // Kept so a future platform-anchored transfer grant admits without an edit
  // here; today only the role name in `ROLE_ADMIN_SECTIONS` can fire (F1).
  transfer: [AuthorizationPrivilege.TransferResourceOffer, AuthorizationPrivilege.TransferResourceAccept],
  // R-F.3 (2026-09-18): the License Manager's platform-level list read — a
  // READ, not a write; every assign/revoke and visibility change in the
  // section keeps its own A12/A14 gate. Settings Admin (defines plans) is
  // deliberately not admitted.
  licensing: [AuthorizationPrivilege.PlatformLicensingListsRead],
  // Both inspector queries are gated on PLATFORM_OPERATIONS_ADMIN since Slice B
  // (server T074). NOT AUTHORIZATION_RESET: that mapping once fired for a role
  // whose every inspector query the server then refused.
  'authorization-policies': [AuthorizationPrivilege.PlatformOperationsAdmin],
  // The declared write privilege of `core.platform_settings`, where the logo is stored.
  logo: [AuthorizationPrivilege.PlatformSettingsAdmin],
};

/**
 * Resolve the sections a viewer may see.
 *
 * NOT a permission check. The server remains the only authority; this hides
 * affordances the viewer cannot use. The route guard (`AdminSectionGuard`)
 * reads this same answer, so a section hidden here and then typed directly
 * into the URL redirects rather than rendering and failing server-side.
 * Predicting the server's answer is what FR-012 forbids.
 */
export const resolveVisibleAdminSections = ({
  privileges,
  roles,
}: {
  privileges: readonly AuthorizationPrivilege[] | undefined;
  roles: readonly RoleName[] | undefined;
}): readonly AdminSectionDescriptor[] => {
  const held = new Set(privileges ?? []);

  // 027-platform-role-redesign (T013, Slice B): the legacy catch-all
  // short-circuit that returned EVERY section to a `PLATFORM_ADMIN` holder is
  // DELETED with the privilege. It was correct while Slice A was additive and
  // exactly wrong afterwards — one privilege showing every admin section while
  // the server had decomposed them per family.

  const heldRoles = new Set(roles ?? []);

  return ADMIN_SECTIONS.filter(section => {
    const admittingPrivileges = SECTION_ADMITTING_PRIVILEGES[section.id];
    const admittingRoles = SECTION_ADMITTING_ROLES[section.id];
    // An unmapped section is HIDDEN, not shown. The previous default was the
    // reverse ("a section added later must not silently disappear"), which was
    // right while nine sections were reachable only by one all-powerful role
    // and wrong the moment narrow roles arrived: it made every new section
    // visible to every admitted role by default, and it is what put
    // `authorization-policies` in front of roles that cannot load it. A section
    // with no entry now has to be answered in `ROLE_ADMIN_SECTIONS`.
    return (
      (admittingPrivileges?.some(privilege => held.has(privilege)) ?? false) ||
      (admittingRoles?.some(role => heldRoles.has(role)) ?? false)
    );
  });
};

/**
 * May this viewer enter the admin area at all?
 *
 * Defined as "has at least one usable section", rather than as its own list of
 * admitting privileges. Two independently-maintained lists is precisely the
 * drift this feature kept paying for: a role admitted at the route with no
 * visible section lands in an empty shell, and a role given a section it cannot
 * reach gets redirected to /restricted from its own nav entry.
 */
export const canUseAdminArea = (input: {
  privileges: readonly AuthorizationPrivilege[] | undefined;
  roles: readonly RoleName[] | undefined;
}): boolean => resolveVisibleAdminSections(input).length > 0;
