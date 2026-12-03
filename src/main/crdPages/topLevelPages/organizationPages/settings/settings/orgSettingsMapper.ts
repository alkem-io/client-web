import { asSettingsValue, type NativeSettingsValue } from '@/domain/community/userCurrent/native/useNativeUserSettings';

export const mapOrgSettings = (settings: NativeSettingsValue | undefined) => ({
  allowUsersMatchingDomainToJoin: settings?.allow_domain_join === true,
  contributionRolesPubliclyVisible: settings?.contribution_roles_publicly_visible === true,
  allowSpaceInvitations: asSettingsValue(settings?.membership)?.allow_space_invitations === true,
  allowApplications: settings?.allow_applications === true,
  secondFactorRequired: asSettingsValue(settings?.security)?.second_factor_required === true,
});
