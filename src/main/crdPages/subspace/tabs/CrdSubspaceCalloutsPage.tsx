import { useTranslation } from 'react-i18next';
import { useOutletContext } from 'react-router-dom';
import { hasMobileFlowBar, SubspaceFlowTabs } from '@/crd/components/space/SubspaceFlowTabs';
import { TabStateHeader } from '@/crd/components/space/TabStateHeader';
import { useMediaQuery } from '@/crd/hooks/useMediaQuery';
import { buildSettingsTabUrl } from '@/main/routing/urlBuilders';
import { CalloutListConnector } from '../../space/callout/CalloutListConnector';
import { FlowStateSearchResultsConnector } from '../../space/callout/FlowStateSearchResultsConnector';
import { useSpaceFeed } from '../../space/hooks/useCrdCalloutList';
import { useFlowStateLayout } from '../../space/hooks/useFlowStateLayout';
import { useCrdSubspaceFlow } from '../hooks/useCrdSubspaceFlow';
import type { SubspaceOutletContext } from '../layout/CrdSubspacePageLayout';

export default function CrdSubspaceCalloutsPage() {
  const { t } = useTranslation('crd-space');
  const { data, mobileMenu, headerActionIcons, search, feed: pageFeed } = useOutletContext<SubspaceOutletContext>();
  const { phases, currentPhaseId, calloutsSetId, canEditFlow, canUpdate, subspaceId, subspaceUrl } = data;
  const { activePhaseId, setActivePhaseId } = useCrdSubspaceFlow(phases, currentPhaseId);
  const isSmallScreen = useMediaQuery('(max-width: 639px)');

  const activePhase = phases.find(p => p.id === activePhaseId);
  const feedLayout = useFlowStateLayout(subspaceId, activePhaseId);

  // The active phase's feed, which the layout's page request loads (021 FR-005).
  const standaloneFeed = useSpaceFeed(
    !pageFeed && activePhase ? subspaceId : undefined,
    activePhase?.id,
    true,
    false,
    false,
    undefined,
    true
  );
  const feed = pageFeed ?? standaloneFeed;
  // Add Post moved to the sidebar — the layout owns the button and its dialog
  // (gated on the calloutsSet's CreateCallout privilege, same as the L0 tabs).

  const editFlowHref = subspaceUrl ? buildSettingsTabUrl(subspaceUrl, 'layout') : undefined;

  const flowTabs = (
    <SubspaceFlowTabs
      phases={phases}
      activePhaseId={activePhaseId}
      onPhaseChange={setActivePhaseId}
      canEditFlow={canEditFlow}
      editFlowHref={editFlowHref}
      action={headerActionIcons}
      mobileMenuOpen={mobileMenu.open}
      onMobileMenuOpenChange={mobileMenu.available ? mobileMenu.onOpenChange : undefined}
      mobileMenuContent={mobileMenu.content}
    />
  );

  return (
    <div className="space-y-6">
      {isSmallScreen ? (
        flowTabs
      ) : (
        <div className="sticky top-16 z-30 pt-4 pb-3 bg-background/95 backdrop-blur-sm">{flowTabs}</div>
      )}

      {/* Active phase description — collapsible (2 lines, 3 on small screens)
          with a "See full description" toggle, identical to the L0 tab
          flow-state description. */}
      {activePhase?.description && <TabStateHeader description={activePhase.description} />}

      {activePhase &&
        (search?.isSearching ? (
          <FlowStateSearchResultsConnector search={search} calloutsSetId={calloutsSetId} />
        ) : feed.notServed ? (
          // The space tree is not served yet: the feed says so in place.
          <p className="text-body text-muted-foreground py-6 text-center">{t('tabs.unavailable')}</p>
        ) : (
          <CalloutListConnector
            callouts={feed.posts}
            calloutsSetId={calloutsSetId}
            canCreate={false}
            canReorder={canUpdate}
            loading={feed.loading}
            layout={feedLayout}
          />
        ))}

      {/* Clearance for the fixed h-14 mobile bottom bar, only while that bar renders (below sm). */}
      {hasMobileFlowBar(phases.length, mobileMenu.available) && <div className="h-20 sm:hidden" aria-hidden="true" />}
    </div>
  );
}
