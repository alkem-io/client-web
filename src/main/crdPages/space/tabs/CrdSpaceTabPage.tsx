import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlowStateSearchResults } from '@/crd/components/search/FlowStateSearchResults';
import { TabStateHeader } from '@/crd/components/space/TabStateHeader';
import { useSpace } from '@/domain/space/context/useSpace';
import { SpaceStageNavigation, SpaceStageWidgets } from '@/domain/space/hooks/useSpacePage';
import { CreateSubspaceDialogs } from '@/main/crdPages/topLevelPages/spaceSettings/subspaces/CreateSubspaceDialogs';
import { useCreateSubspace } from '@/main/crdPages/topLevelPages/spaceSettings/subspaces/useCreateSubspace';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { CalloutFormConnector } from '../callout/CalloutFormConnector';
import { CalloutListConnector } from '../callout/CalloutListConnector';
import { useCrdCalloutList } from '../hooks/useCrdCalloutList';
import { useFlowStateLayout } from '../hooks/useFlowStateLayout';
import { useSidebarFlowStateSearch } from '../hooks/useSidebarFlowStateSearch';
import { SpaceTabSidebarConnector } from '../layout/SpaceTabSidebarConnector';
import { resolveSidebarPlan } from '../layout/sidebarWidgetPlan';

type CrdSpaceTabPageProps = {
  tabPosition: number;
  /** Opens the layout-owned shared About dialog (single mount, see CrdSpacePageLayout). */
  onOpenAbout: () => void;
};

export default function CrdSpaceTabPage({ tabPosition, onOpenAbout }: CrdSpaceTabPageProps) {
  const { t } = useTranslation(['crd-common', 'crd-space']);
  const { spaceId } = useUrlResolver();
  const { space, permissions } = useSpace();

  const {
    callouts,
    tagCounts,
    navigation,
    sidebar,
    calloutsSetId,
    classificationTagsets,
    canCreateCallout,
    canReorderCallouts,
    tabDescription,
    flowStateForNewCallouts,
    loading,
    unavailable,
  } = useCrdCalloutList({ tabPosition });
  const feedLayout = useFlowStateLayout(spaceId, flowStateForNewCallouts?.id);

  const [createOpen, setCreateOpen] = useState(false);

  // Create Subspace — the `createSubspace` sidebar widget (A-03: the former
  // Subspaces-tab action slot is retired, so the button follows the tab
  // configuration). The page keeps the dialog + flow; the connector renders
  // the button. Template queries fire only when the widget is configured on
  // this tab AND the viewer can create subspaces (FR-012/FR-019).
  const sidebarWire = flowStateForNewCallouts?.settings.sidebar ?? [];
  const sidebarPlan = resolveSidebarPlan(sidebarWire);
  // The Subspaces dialog (opened from the `subspaceLinks` widget's "Show all")
  // also offers Create Subspace, so the dialog + template queries must be live
  // for either entry point — not only the dedicated `createSubspace` widget.
  const hasCreateSubspaceEntry = sidebarPlan.includes('createSubspace') || sidebarPlan.includes('subspaceLinks');
  const canCreateSubspace = hasCreateSubspaceEntry && permissions.canCreateSubspaces;
  const createSubspace = useCreateSubspace(spaceId ?? '', { navigateOnCreate: true });

  // The desktop and mobile sidebars share the configured search widget's state.
  const search = useSidebarFlowStateSearch({
    enabled: sidebarPlan.includes('search'),
    tagsSpaceId: space.id,
    feedTags: tagCounts,
    flowStateId: flowStateForNewCallouts?.id,
  });

  return (
    <>
      <SpaceStageWidgets value={sidebar}>
        <SpaceStageNavigation value={navigation}>
          <Suspense fallback={null}>
            <SpaceTabSidebarConnector
              sidebar={sidebarWire}
              calloutsSetId={calloutsSetId}
              classificationTagsets={classificationTagsets}
              tabPosition={tabPosition}
              canCreatePost={canCreateCallout}
              onCreatePost={() => setCreateOpen(true)}
              onAboutClick={onOpenAbout}
              onCreateSubspace={createSubspace.openDialog}
              search={search.section}
            />
          </Suspense>
        </SpaceStageNavigation>
      </SpaceStageWidgets>

      <div className="space-y-6">
        <TabStateHeader description={tabDescription} />

        {search.isSearching ? (
          <FlowStateSearchResults
            status="notAvailable"
            labels={{ notAvailable: t('crd-space:knowledge.search.notAvailable') }}
          />
        ) : unavailable ? (
          // The space tree is not served yet: the feed says so in place.
          <p className="text-body text-muted-foreground py-6 text-center">{t('crd-space:tabs.unavailable')}</p>
        ) : (
          <CalloutListConnector
            callouts={callouts}
            calloutsSetId={calloutsSetId}
            canReorder={canReorderCallouts}
            loading={loading}
            layout={feedLayout}
          />
        )}
      </div>

      <Suspense fallback={null}>
        {canCreateCallout && (
          <CalloutFormConnector
            open={createOpen}
            onOpenChange={setCreateOpen}
            calloutsSetId={calloutsSetId}
            activeFlowStateName={flowStateForNewCallouts?.displayName}
            defaultTemplateId={flowStateForNewCallouts?.defaultCalloutTemplate?.id}
          />
        )}

        {canCreateSubspace && <CreateSubspaceDialogs createSubspace={createSubspace} />}
      </Suspense>
    </>
  );
}
