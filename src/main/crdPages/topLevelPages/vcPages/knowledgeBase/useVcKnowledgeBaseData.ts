import { useTranslation } from 'react-i18next';
import { useV2VcIdentityQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import useKnowledgeBase from '@/domain/community/virtualContributor/knowledgeBase/useKnowledgeBase';
import { useSpaceFeed } from '@/main/crdPages/space/hooks/useCrdCalloutList';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { mapVcKnowledgeBaseToViewProps } from './vcKnowledgeBaseMapper';

/**
 * Integration hook for the CRD Knowledge Base page. Reuses the shared
 * `useKnowledgeBase` (callouts + refresh + description + access) and adds VC
 * identity + last-updated formatting, then maps to the CRD view props. The
 * callouts list is returned raw for the page to feed into the CRD callouts feed.
 */
export const useVcKnowledgeBaseData = () => {
  const { t } = useTranslation('crd-space');
  const { vcId } = useUrlResolver();

  const kb = useKnowledgeBase({ id: vcId });
  const feed = useSpaceFeed(kb.hasReadAccess ? kb.id : undefined, undefined, false, false, false, undefined, true);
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
    canRefresh: canCreateCallout,
    lastUpdatedValue: t('tabs.unavailable'),
    onRefresh: kb.ingestKnowledge,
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
