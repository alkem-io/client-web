import { TagsetReservedName } from '@/core/apollo/generated/graphql-schema';
import type { ClassificationTagsetModel } from '@/domain/collaboration/calloutsSet/Classification/ClassificationTagset.model';
import type { InnovationFlowStateModel } from '@/domain/collaboration/InnovationFlow/models/InnovationFlowStateModel';
import { toWireSidebar } from '@/main/crdPages/space/layout/sidebarWidgetPlan';
import type { UrlResolverContextValue } from '@/main/routing/urlResolver/UrlResolverProvider';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import type { SpaceAboutLightModel } from '../../about/model/spaceAboutLight.model';
import { useSpace } from '../../context/useSpace';
import { orderedStages, stageSettings, useSpacePageData } from '../../hooks/useSpacePage';

interface SpaceTabProvided {
  urlInfo: UrlResolverContextValue;
  innovationFlowStates: InnovationFlowStateModel[] | undefined;
  flowStateForNewCallouts: InnovationFlowStateModel | undefined;
  about: SpaceAboutLightModel | undefined;
  classificationTagsets: ClassificationTagsetModel[];
  calloutsSetId: string | undefined;
  tabDescription: string;
  canEditInnovationFlow: boolean;
  refetch: () => Promise<unknown>;
  loading: boolean;
  updating: boolean;
}

type useSpaceTabProviderParams = {
  tabPosition: number;
  skip?: boolean;
};

/**
 * 021 F028: the tab's stage from the D2 Space document the layout loaded; natively there is no calloutsSet or
 * innovation-flow wrapper, so the set id is the space id. Stage settings also drive the per-tab sidebar.
 */
const useSpaceTabProvider = ({ tabPosition, skip }: useSpaceTabProviderParams): SpaceTabProvided => {
  const urlInfo = useUrlResolver();
  const {
    space: { id: spaceId },
  } = useSpace();
  const node = useSpacePageData(skip ? undefined : spaceId || undefined, 'space')?.node;
  const stages = node && 'stages' in node ? orderedStages(node.stages) : undefined;
  const innovationFlowStates = stages?.map(stage => {
    const settings = stageSettings(stage.settings);
    return {
      id: stage.id,
      displayName: stage.name,
      description: stage.description ?? undefined,
      settings: {
        allowNewCallouts: settings.allow_new_posts !== false,
        sidebar: toWireSidebar(settings.sidebar ?? []),
        visible: settings.visible,
      },
      sortOrder: stage.sortOrder,
      // The phase default post template: Add Post on this tab opens prefilled from it.
      defaultCalloutTemplate: stage.defaultTemplate
        ? { id: stage.defaultTemplate.id, profile: { displayName: stage.defaultTemplate.about.displayName ?? '' } }
        : null,
    };
  });
  const flowState = innovationFlowStates?.[tabPosition];

  return {
    urlInfo,
    innovationFlowStates,
    flowStateForNewCallouts: flowState,
    about: undefined,
    classificationTagsets: flowState ? [{ name: TagsetReservedName.FlowState, tags: [flowState.displayName] }] : [],
    calloutsSetId: node?.id,
    tabDescription: flowState?.description ?? '',
    canEditInnovationFlow: false,
    refetch: () => Promise.resolve(),
    loading: !skip && !node,
    updating: false,
  };
};

export default useSpaceTabProvider;
