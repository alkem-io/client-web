import { describe, expect, test } from 'vitest';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { getOfferedPlatformRoles, getViewOnlyPlatformRoles, RELEVANT_ROLES } from '../useRoleSetManager';

describe('getViewOnlyPlatformRoles — read-only offer (corr-client-web-7)', () => {
  test('offers nothing for undefined privileges', () => {
    expect(getViewOnlyPlatformRoles(undefined)).toEqual([]);
  });

  test('offers nothing for a holder of neither read privilege', () => {
    expect(getViewOnlyPlatformRoles([AuthorizationPrivilege.PlatformRolesAssign])).toEqual([]);
  });

  test('plain READ (legacy admitter) offers both role families', () => {
    const roles = getViewOnlyPlatformRoles([AuthorizationPrivilege.Read]);
    for (const role of RELEVANT_ROLES.Platform) {
      expect(roles).toContain(role);
    }
  });

  // client-2: PLATFORM_ROLE_HOLDERS_READ is also an additive admitter for the
  // 4 Feature roles' view-only offer — mirrors the widening already applied
  // to plain READ, so a Platform-roles-holder-read holder sees the full 14.
  test('PLATFORM_ROLE_HOLDERS_READ alone offers the full 14 roles (both role families)', () => {
    const roles = getViewOnlyPlatformRoles([AuthorizationPrivilege.PlatformRoleHoldersRead]);
    expect(roles).toHaveLength(14);
    expect(roles).toEqual(expect.arrayContaining(RELEVANT_ROLES.Platform.slice(10)));
  });

  test('FEATURE_ROLE_HOLDERS_READ alone offers only the 4 feature roles', () => {
    const roles = getViewOnlyPlatformRoles([AuthorizationPrivilege.FeatureRoleHoldersRead]);
    expect(roles).toEqual(RELEVANT_ROLES.Platform.slice(10));
  });

  test('both holder-read privileges together offer the full 14', () => {
    const roles = getViewOnlyPlatformRoles([
      AuthorizationPrivilege.PlatformRoleHoldersRead,
      AuthorizationPrivilege.FeatureRoleHoldersRead,
    ]);
    expect(roles).toHaveLength(14);
  });
});

// FR-012: pinned here so a future edit to the read-only fallback in
// CrdAdminGlobalRolesPage.tsx can't silently widen who gets manage access.
describe('getOfferedPlatformRoles — manage gate unchanged', () => {
  test('a legacy PlatformAdmin-equivalent holder (READ + GRANT, no PLATFORM_ROLES_ASSIGN) is offered no manage roles', () => {
    expect(getOfferedPlatformRoles([AuthorizationPrivilege.Read, AuthorizationPrivilege.Grant])).toEqual([]);
  });
});

// corr-client-web-8: the two assigner privileges gate DISJOINT role families
// server-side and must be UNIONED, not short-circuited — a legacy
// `global-admin` (PLATFORM_ROLES_ASSIGN only, no FEATURE_ROLE_ASSIGN) must be
// offered exactly the 10 `Platform …` roles, never the 4 `Feature …` roles the
// server would reject.
describe('getOfferedPlatformRoles — per-family union (corr-client-web-8)', () => {
  test('PLATFORM_ROLES_ASSIGN alone offers only the 10 platform admin roles, not the 4 feature roles', () => {
    const roles = getOfferedPlatformRoles([AuthorizationPrivilege.PlatformRolesAssign]);
    expect(roles).toEqual(RELEVANT_ROLES.Platform.slice(0, 10));
  });

  test('FEATURE_ROLE_ASSIGN alone offers only the 4 feature roles', () => {
    const roles = getOfferedPlatformRoles([AuthorizationPrivilege.FeatureRoleAssign]);
    expect(roles).toEqual(RELEVANT_ROLES.Platform.slice(10));
  });

  test('both privileges together offer the full 14 (platform-roles-admin, T005/SC-009)', () => {
    const roles = getOfferedPlatformRoles([
      AuthorizationPrivilege.PlatformRolesAssign,
      AuthorizationPrivilege.FeatureRoleAssign,
    ]);
    expect(roles).toHaveLength(14);
  });
});
