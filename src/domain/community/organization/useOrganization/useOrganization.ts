import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { useOrganizationContext } from '../hooks/useOrganizationContext';

export default function useOrganizationProvider() {
  const { loading, canReadUsers, native } = useOrganizationContext();
  return {
    permissions: {
      canEdit: native?.can.privileges.includes(AuthorizationPrivilege.Update) ?? false,
      canReadUsers,
      canManageCommunityAsSupport:
        native?.can.privileges.includes(AuthorizationPrivilege.PlatformSupportOrgMembership) ?? false,
    },
    loading,
  };
}
