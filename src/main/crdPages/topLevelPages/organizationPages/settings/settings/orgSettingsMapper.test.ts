import { expect, test } from 'vitest';
import { mapOrgSettings } from './orgSettingsMapper';

test('maps the effective native organization settings, including the read-only security object', () => {
  expect(
    mapOrgSettings({
      allow_domain_join: true,
      contribution_roles_publicly_visible: true,
      membership: { allow_space_invitations: false },
      allow_applications: true,
      security: { second_factor_required: true },
    })
  ).toEqual({
    allowUsersMatchingDomainToJoin: true,
    contributionRolesPubliclyVisible: true,
    allowSpaceInvitations: false,
    allowApplications: true,
    secondFactorRequired: true,
  });
});
