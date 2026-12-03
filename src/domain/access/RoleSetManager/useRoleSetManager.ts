import { AuthorizationPrivilege, RoleName } from '@/core/apollo/generated/graphql-schema';

// The 10 `Platform …` administration roles — assignable only by a holder of
// `PLATFORM_ROLES_ASSIGN` (FR-012).
const PLATFORM_ADMIN_ROLES = [
  RoleName.PlatformRolesAdmin,
  RoleName.PlatformContentFullAccess,
  RoleName.PlatformResourceAdmin,
  RoleName.PlatformSettingsAdmin,
  RoleName.PlatformOperationsAdmin,
  RoleName.PlatformUsersAdmin,
  RoleName.PlatformSupport,
  RoleName.PlatformLicenseManager,
  RoleName.PlatformSpacesReader,
  RoleName.PlatformAuditReader,
] as const;

// The 4 `Feature …` roles — assignable by a holder of `FEATURE_ROLE_ASSIGN`
// (Platform Users Admin) or by anyone who can assign the full Platform set.
const FEATURE_ROLES = [
  RoleName.FeatureBetaTester,
  RoleName.FeatureVirtualAssistant,
  RoleName.FeatureOrganizationCreator,
  // Successor of the retired legacy `PLATFORM_VC_CAMPAIGN`.
  RoleName.FeatureVcCampaign,
] as const;

// 027-platform-role-redesign (T013/T014, Slice B): the `LEGACY_PLATFORM_ROLES`
// array is DELETED, exactly as sec-client-web-1 said it would be — "deleted in
// the same commit that retires the credentials in Slice B".
//
// It existed to keep a revoke-only affordance for the ten legacy platform
// credentials through the additive window, so a compromised or offboarded legacy
// holder could be removed from the console rather than by hand-crafted GraphQL.
// The credentials are gone from `RoleName` and their stored rows are dropped by
// the server's `DropLegacyPlatformRoles` migration, so there is nothing left to
// revoke — and offering a role the schema no longer has would be a compile error
// at best and an always-rejected button at worst.
export const RELEVANT_ROLES = {
  Community: [RoleName.Admin, RoleName.Lead, RoleName.Member],
  Organization: [RoleName.Owner, RoleName.Admin, RoleName.Associate],
  Platform: [...PLATFORM_ADMIN_ROLES, ...FEATURE_ROLES],
} as const;

/**
 * FR-012: which role *set* an operator may offer/assign, read from `myPrivileges`
 * on the platform role-set. This is the **only** client-side authorization
 * decision this feature makes — no assignment rule (holder kind, spaces-reader,
 * audit-reader exclusion, last-roles-admin) is reimplemented here. The server
 * remains the sole enforcement point; this filter only decides what to *offer*
 * and, as a consequence, keeps the holder-list read from ever spanning both
 * role sets in one request (FR-032).
 *
 * corr-client-web-8: the two privileges gate DISJOINT role families server-side
 * (platform.role.assignment.rules.service.ts `assignerPrivilegeFor` — the 4
 * `Feature …` roles require `FEATURE_ROLE_ASSIGN`, the 10 `Platform …` roles
 * require `PLATFORM_ROLES_ASSIGN`) and must therefore be UNIONED, not
 * short-circuited. A holder of `PLATFORM_ROLES_ASSIGN` alone must not be offered
 * the Feature roles — short-circuiting on the first privilege used to offer such
 * an operator every role including the Feature ones, which the server then
 * rejected on every assign/revoke. `platform-roles-admin` holds both
 * privileges, so it still gets the full 14 (T005/SC-009 unaffected).
 */
export const getOfferedPlatformRoles = (
  myPrivileges: AuthorizationPrivilege[] | undefined
): (typeof RELEVANT_ROLES.Platform)[number][] => {
  if (!myPrivileges) {
    return [];
  }
  const roles: (typeof RELEVANT_ROLES.Platform)[number][] = [];
  if (myPrivileges.includes(AuthorizationPrivilege.PlatformRolesAssign)) {
    roles.push(...PLATFORM_ADMIN_ROLES);
  }
  if (myPrivileges.includes(AuthorizationPrivilege.FeatureRoleAssign)) {
    roles.push(...FEATURE_ROLES);
  }
  return roles;
};

/**
 * 027-platform-role-redesign (T013, Slice B): `isLegacyPlatformAdminEquivalent`,
 * `getOfferedLegacyPlatformRoles` and client-14's per-role
 * `canRevokeLegacyPlatformRole` are DELETED with the roles they offered.
 *
 * The gate was subtle and worth recording: sec-client-web-4/spec-clientweb-3
 * found that gating the legacy panel on `PLATFORM_ROLES_ASSIGN` offered a Remove
 * button to a bare Platform Roles Admin whose click the server always rejected —
 * because the legacy branch checked a resolver-local `[GLOBAL_ADMIN]` policy, not
 * the widened role-set rule. The fix was to gate on plain `READ` + `GRANT`, the
 * closest client-observable signal for "legacy PlatformAdmin-equivalent".
 *
 * All of it is moot now: the server deleted that resolver-local pin (T077) and
 * the roles it protected. Do not reintroduce a `READ` + `GRANT` gate here — after
 * FR-007(c) split the broad `GRANT`, that pair no longer identifies any role.
 */

/**
 * corr-client-web-7: `getOfferedPlatformRoles` decides who may *manage*
 * (grant/revoke) the 13 target roles — but a legacy holder-list-read
 * privilege (plain `READ`, or `PLATFORM_ROLE_HOLDERS_READ` /
 * `FEATURE_ROLE_HOLDERS_READ`) authorizes *reading* those roles' holders
 * without authorizing management. Before this feature, GLOBAL_SUPPORT and
 * GLOBAL_LICENSE_MANAGER could reach this page and see holder lists; folding
 * them straight into `noAssignablePrivilege` withdraws that read visibility
 * with no server-side change behind it. This is a separate, narrower offer:
 * a role appears here only when the operator can actually have its holder
 * list read, and the caller renders it read-only (view only, no add/remove)
 * rather than predicting a management rule.
 *
 * client-2: `PLATFORM_ROLE_HOLDERS_READ` is, like plain `READ`, an additive
 * admitter for BOTH role families — not scoped to the 10 Platform roles
 * only. A holder of just `PLATFORM_ROLE_HOLDERS_READ` still needs to see the
 * 4 Feature roles' holders (e.g. to confirm nobody unexpected holds one), so
 * it is included in both checks below; `FEATURE_ROLE_HOLDERS_READ` stays
 * scoped to the Feature roles only.
 */
export const getViewOnlyPlatformRoles = (
  myPrivileges: AuthorizationPrivilege[] | undefined
): (typeof RELEVANT_ROLES.Platform)[number][] => {
  if (!myPrivileges) {
    return [];
  }
  const roles: (typeof RELEVANT_ROLES.Platform)[number][] = [];
  if (
    myPrivileges.includes(AuthorizationPrivilege.Read) ||
    myPrivileges.includes(AuthorizationPrivilege.PlatformRoleHoldersRead)
  ) {
    roles.push(...PLATFORM_ADMIN_ROLES);
  }
  if (
    myPrivileges.includes(AuthorizationPrivilege.Read) ||
    myPrivileges.includes(AuthorizationPrivilege.FeatureRoleHoldersRead) ||
    myPrivileges.includes(AuthorizationPrivilege.PlatformRoleHoldersRead)
  ) {
    roles.push(...FEATURE_ROLES);
  }
  return roles;
};

/**
 * SC-009 / FR-002: only the 3 `Feature …` roles may be held by an organization.
 * A `platform-*` role's organization section is never rendered — the server
 * rejects such a grant twice over (assignment rule 2, and
 * `organizationPolicy.maximum = 0`), so offering it would be predicting a rule.
 */
export const isFeaturePlatformRole = (role: RoleName): boolean => (FEATURE_ROLES as readonly RoleName[]).includes(role);
