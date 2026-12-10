import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import type { NotificationGroupsViewerRolesQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { RoleName } from '@/core/apollo/generated-v2/legacy-vocabulary';
import type { PlatformPrivilegeWrapper } from '@/domain/community/userCurrent/CurrentUserProvider/usePlatformPrivilegeWrapper';
import type { NotificationPrivileges } from './userNotificationsMapper';

/** The platform roles that receive the platform-admin notifications, as the server routes them. */
const PLATFORM_ADMIN_NOTIFICATION_ROLES: readonly RoleName[] = [
  RoleName.PlatformRolesAdmin,
  RoleName.PlatformUsersAdmin,
  RoleName.PlatformSupport,
  RoleName.PlatformLicenseManager,
];

type ViewerRoles = NotificationGroupsViewerRolesQuery['viewer'];

type NotificationPrivilegeSources = {
  platformPrivilegeWrapper?: PlatformPrivilegeWrapper;
  platformRoles: readonly RoleName[];
  /** The viewer's space and organization roles; undefined while they load. */
  viewer?: ViewerRoles;
};

const holdsRole = (memberships: readonly { roles: readonly string[] }[], role: RoleName) =>
  memberships.some(membership => membership.roles.includes(role));

/**
 * The gates of the role-based notification groups, from the viewer's own roles: a space admin or lead, an organization
 * admin (an owner who is not admin does not qualify) and the platform-admin routing roles. The server selects
 * recipients from the same roles and serves no notification-receipt privilege. As the legacy gates did, they follow the
 * viewer, not the user whose settings are open.
 */
export const toNotificationPrivileges = ({
  platformPrivilegeWrapper,
  platformRoles,
  viewer,
}: NotificationPrivilegeSources): NotificationPrivileges => {
  const actor = viewer?.actor;
  const memberships = actor && 'memberships' in actor ? actor.memberships : [];
  const organizations = actor && 'organizations' in actor ? actor.organizations : [];
  return {
    // Administering another user's notification preferences is a user-record action, owned by PLATFORM_USERS_ADMIN.
    isPlatformAdmin: Boolean(platformPrivilegeWrapper?.hasPlatformPrivilege(AuthorizationPrivilege.PlatformUsersAdmin)),
    canReceivePlatformAdminNotifications: platformRoles.some(role => PLATFORM_ADMIN_NOTIFICATION_ROLES.includes(role)),
    isOrganizationAdmin: holdsRole(organizations, RoleName.Admin),
    isSpaceAdmin: holdsRole(memberships, RoleName.Admin),
    isSpaceLead: holdsRole(memberships, RoleName.Lead),
  };
};
