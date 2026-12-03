import { renderHook } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import useOrganizationProvider from './useOrganization';

const context = vi.hoisted(() => vi.fn());
vi.mock('../hooks/useOrganizationContext', () => ({ useOrganizationContext: context }));

test.each([
  [[AuthorizationPrivilege.Update], true, false],
  [[AuthorizationPrivilege.PlatformSupportOrgMembership], false, true],
  [[AuthorizationPrivilege.RolesetEntryRoleInvite], false, false],
  [[], false, false],
])('uses the evaluator privileges on the organization (%j)', (privileges, canEdit, canManageCommunityAsSupport) => {
  context.mockReturnValue({ loading: false, canReadUsers: false, native: { can: { privileges } } });
  expect(renderHook(useOrganizationProvider).result.current.permissions).toMatchObject({
    canEdit,
    canManageCommunityAsSupport,
  });
});
