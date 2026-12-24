import { AuthorizationPrivilege, CalloutAllowedActors } from '@/core/apollo/generated/graphql-schema';
import type { CalloutSettingsModelFull } from '../../callout/models/CalloutSettingsModel';

interface CollaborationPermissionsParams {
  callout:
    | {
        authorization?: {
          myPrivileges?: AuthorizationPrivilege[];
        };
        settings: {
          contribution: CalloutSettingsModelFull['contribution'];
        };
      }
    | undefined;
}

const useCalloutCollaborationPermissions = ({ callout }: CollaborationPermissionsParams) => {
  const settings = callout?.settings.contribution;
  const privileges = callout?.authorization?.myPrivileges ?? [];
  return {
    canCreateContribution: Boolean(
      settings?.enabled &&
        settings.canAddContributions !== CalloutAllowedActors.None &&
        privileges.includes(AuthorizationPrivilege.Contribute) &&
        (settings.canAddContributions !== CalloutAllowedActors.Admins ||
          privileges.includes(AuthorizationPrivilege.Update))
    ),
  };
};

export default useCalloutCollaborationPermissions;
