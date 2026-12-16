import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useV2VcIdentityQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { useAgentKnowledgeRefreshStatus } from '@/domain/community/virtualContributor/knowledgeBase/useAgentKnowledgeRefreshStatus';
import useKnowledgeBase from '@/domain/community/virtualContributor/knowledgeBase/useKnowledgeBase';
import { useSpaceFeed } from '@/main/crdPages/space/hooks/useCrdCalloutList';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { mapVcKnowledgeBaseToViewProps } from './vcKnowledgeBaseMapper';

/**
 * Integration hook for the CRD Knowledge Base page. Reuses the shared
 * `useKnowledgeBase` (callouts + refresh + description + access) and adds VC
 * identity and the manager's refresh status (as on the settings tab), then maps to the CRD view props. The
 * callouts list is returned raw for the page to feed into the CRD callouts feed.
 */
export const useVcKnowledgeBaseData = () => {
  const { t, i18n } = useTranslation('crd-space');
  const { vcId } = useUrlResolver();

  const kb = useKnowledgeBase({ id: vcId });
  const refreshStatus = useAgentKnowledgeRefreshStatus(vcId, kb.canRefresh);
  let lastUpdatedValue: string | undefined;
  if (refreshStatus.lastUpdatedUnavailable) lastUpdatedValue = t('tabs.unavailable');
  else if (refreshStatus.lastUpdatedIso)
    lastUpdatedValue = format(new Date(refreshStatus.lastUpdatedIso), 'PPpp', {
      locale: resolveDateFnsLocale(i18n.language),
    });
  const onRefresh = async () => {
    if (vcId && (await kb.ingestKnowledge())) refreshStatus.checkStatus(vcId);
  };
  const feed = useSpaceFeed(kb.hasReadAccess ? kb.id : undefined, undefined);
  const canEditDescription = kb.privileges.includes('UPDATE');
  const canCreateCallout = kb.privileges.includes('CREATE_CALLOUT');
  const { data: identityData } = useV2VcIdentityQuery({ variables: { id: vcId ?? '' }, skip: !vcId });
  const identity = identityData?.node;
  const vc = identity?.entityType === 'virtual_contributor' && 'can' in identity ? identity : undefined;

  const viewProps = mapVcKnowledgeBaseToViewProps({
    loading: kb.loading,
    noAccess: !kb.hasReadAccess && !kb.loading,
    vcId,
    displayName: vc?.about.displayName ?? undefined,
    avatarUrl: aboutImage(vc?.about, 'avatar')?.uri,
    description: kb.knowledgeBaseDescription,
    canRefresh: kb.canRefresh,
    lastUpdatedValue,
    refreshInProgress: refreshStatus.refreshInProgress,
    checkingStatus: refreshStatus.checkingStatus,
    // Polling stops after a while, so a long refresh needs a way to read its status again.
    onCheckStatus: vcId && kb.canRefresh ? () => refreshStatus.checkStatus(vcId) : undefined,
    onRefresh,
    refreshing: kb.ingestLoading,
    calloutsCount: feed.posts.length,
  });

  return {
    vcId,
    displayName: vc?.about.displayName ?? undefined,
    profileUrl: vc?.url ?? undefined,
    viewProps,
    canEditDescription,
    onSaveDescription: kb.updateDescription,
    callouts: feed.posts,
    calloutsSetId: kb.id,
    canCreateCallout,
    canReorder: canEditDescription,
    calloutsLoading: Boolean(kb.id && feed.loading),
  };
};
