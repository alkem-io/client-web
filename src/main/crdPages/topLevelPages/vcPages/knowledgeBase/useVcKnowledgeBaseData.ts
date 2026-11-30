import type { ApolloError } from '@apollo/client';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import {
  useVirtualContributorKnowledgeBaseLastUpdatedQuery,
  useVirtualContributorProfileWithModelCardQuery,
} from '@/core/apollo/generated/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import type { CalloutModelLightExtended } from '@/domain/collaboration/callout/models/CalloutModelLight';
import useKnowledgeBase from '@/domain/community/virtualContributor/knowledgeBase/useKnowledgeBase';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { mapVcKnowledgeBaseToViewProps } from './vcKnowledgeBaseMapper';

/**
 * Integration hook for the CRD Knowledge Base page. Reuses the shared
 * `useKnowledgeBase` (callouts + refresh + description + access) and adds VC
 * identity + last-updated formatting, then maps to the CRD view props. The
 * callouts list is returned raw for the page to feed into the CRD callouts feed.
 */
export const useVcKnowledgeBaseData = () => {
  const { i18n } = useTranslation('crd-profilePages');
  const { vcId } = useUrlResolver();

  const kb = useKnowledgeBase({ id: vcId });
  const handleError = useApolloErrorHandler();

  const onSaveDescription = async (next: string): Promise<boolean> => {
    try {
      await kb.updateDescription({ description: next });
      return true;
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
      return false;
    }
  };

  const { data: identityData } = useVirtualContributorProfileWithModelCardQuery({
    // biome-ignore lint/style/noNonNullAssertion: ensured by skip
    variables: { id: vcId! },
    skip: !vcId,
  });
  const profile = identityData?.lookup.virtualContributor?.profile;

  const { data: lastUpdatedData } = useVirtualContributorKnowledgeBaseLastUpdatedQuery({
    // biome-ignore lint/style/noNonNullAssertion: ensured by skip
    variables: { id: vcId! },
    skip: !vcId || !kb.hasReadAccess,
  });
  const lastUpdated = lastUpdatedData?.virtualContributor?.aiPersona?.bodyOfKnowledgeLastUpdated;
  const lastUpdatedValue = lastUpdated
    ? format(new Date(lastUpdated), 'PPp', { locale: resolveDateFnsLocale(i18n.language) })
    : undefined;

  const viewProps = mapVcKnowledgeBaseToViewProps({
    loading: kb.loadingPrivileges || kb.loading,
    noAccess: !kb.hasReadAccess && !kb.loadingPrivileges,
    vcId,
    displayName: profile?.displayName,
    avatarUrl: profile?.avatar?.uri,
    description: kb.knowledgeBaseDescription,
    canRefresh: kb.canCreateCallout,
    lastUpdatedValue,
    onRefresh: () => {
      void kb.ingestKnowledge();
    },
    refreshing: kb.ingestLoading,
    calloutsCount: kb.callouts?.length ?? 0,
  });

  return {
    vcId,
    displayName: profile?.displayName,
    profileUrl: profile?.url,
    viewProps,
    canEditDescription: kb.canCreateCallout,
    onSaveDescription,
    callouts: (kb.callouts ?? []) as CalloutModelLightExtended[],
    calloutsSetId: kb.calloutsSetId,
    canCreateCallout: kb.canCreateCallout,
    canReorder: kb.canCreateCallout,
    calloutsLoading: kb.calloutsSetLoading,
  };
};
