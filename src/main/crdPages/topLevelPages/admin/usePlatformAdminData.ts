import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';

const knownPrivilege = (name: string): name is AuthorizationPrivilege =>
  Object.values(AuthorizationPrivilege).some(value => value === name);

// The existing guard and navigation still share adminSectionAccess. Their source is the foundation viewer's
// platform privileges and roles (viewer.graphql platformPrivileges/platformRoles); never reconstruct platform
// privileges from a held role.
export function usePlatformAdminData() {
  const { nativePlatformPrivileges = [], platformRoles, loading } = useCurrentUserContext();
  return { privileges: nativePlatformPrivileges.filter(knownPrivilege), roles: platformRoles, loading };
}
