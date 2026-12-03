import type { ApolloError } from '@apollo/client';
import { Navigate } from 'react-router-dom';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { UserAssistantTabView } from '@/crd/components/user/settings/UserAssistantTabView';
import { useAssistantEnabled } from '@/main/assistant/useAssistantEnabled';
import { buildSettingsTabUrl } from '@/main/routing/urlBuilders';
import useUserPageRouteContext from '../../useUserPageRouteContext';
import { useAssistantGrant } from './useUserAssistantTabData';

/**
 * Integration page for the User → Settings → Assistant tab (US4 / FR-018).
 *
 * Wires `useAssistantGrant`: the **dynamic** tool surface (Config.assistantCapabilities; the toggle list is
 * enumerated from it, never a hardcoded enum, FR-006) over the user's grant, with an optimistic toggle persisted by
 * setLabels and reverted on failure. While the grant cannot be read the tab shows it unavailable.
 *
 * Gated behind the same auth + assistant feature flag as the panel
 * (`useAssistantEnabled`); when off, the route redirects to the profile tab so
 * the tab is never reachable while the feature ships OFF.
 */
const CrdUserAssistantTab = () => {
  const handleError = useApolloErrorHandler();
  const isAssistantEnabled = useAssistantEnabled();
  const { userId, profileUrl } = useUserPageRouteContext();

  const { loading, rows, onToggle } = useAssistantGrant(userId, !isAssistantEnabled);

  const handleToggle = async (capabilityName: string, next: boolean) => {
    try {
      await onToggle(capabilityName, next);
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
    }
  };

  // Feature flag OFF → the tab is not exposed; bounce to the profile tab.
  if (!isAssistantEnabled) {
    return <Navigate to={profileUrl ? buildSettingsTabUrl(profileUrl, 'profile') : '..'} replace={true} />;
  }

  if (!loading && rows === null) return <ContentUnavailable />;

  return <UserAssistantTabView loading={loading} capabilities={rows ?? []} onToggle={handleToggle} />;
};

export default CrdUserAssistantTab;
