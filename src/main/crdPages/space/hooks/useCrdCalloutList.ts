import { LicenseEntitlementType } from '@/core/apollo/generated/graphql-schema';
import { useCalloutsSetAuthorization } from '@/domain/collaboration/calloutsSet/authorization/useCalloutsSetAuthorization';
import { useSpace } from '@/domain/space/context/useSpace';
import { useSpaceStageRows } from '@/domain/space/hooks/useSpacePage';
import useSpaceTabProvider from '@/domain/space/layout/tabbedLayout/SpaceTabProvider';
import { resolveSidebarPlan } from '../layout/sidebarWidgetPlan';

type UseCrdCalloutListParams = {
  tabPosition: number;
  skip?: boolean;
};

/** The ordered ids for the feed's placeholders. */
export type CrdFeedCallout = { id: string; sortOrder: number };

export const useSpaceFeed = useSpaceStageRows;

export function useCrdCalloutList({ tabPosition, skip }: UseCrdCalloutListParams) {
  const { calloutsSetId, classificationTagsets, flowStateForNewCallouts, tabDescription } = useSpaceTabProvider({
    tabPosition,
    skip,
  });
  const { canCreateCallout, canMoveCallouts } = useCalloutsSetAuthorization({ calloutsSetId, skip });
  const { entitlements } = useSpace();
  const stageId = flowStateForNewCallouts?.id;
  const sidebar = resolveSidebarPlan(flowStateForNewCallouts?.settings.sidebar ?? []);
  const feed = useSpaceFeed(
    skip || !stageId ? undefined : calloutsSetId,
    stageId,
    false,
    sidebar.includes('search'),
    sidebar.includes('updates') || sidebar.includes('subspaceLinks'),
    {
      calendar: sidebar.includes('events'),
      virtualContributors:
        sidebar.includes('virtualContributors') &&
        Boolean(entitlements?.includes(LicenseEntitlementType.SpaceFlagVirtualContributorAccess)),
    },
    true
  );

  return {
    callouts: feed.posts,
    tagCounts: feed.tags,
    navigation: feed.navigation,
    sidebar: feed.sidebar,
    calloutsSetId,
    classificationTagsets,
    canCreateCallout,
    canReorderCallouts: canMoveCallouts,
    tabDescription: tabDescription ?? '',
    flowStateForNewCallouts,
    loading: feed.loading,
    unavailable: feed.notServed,
  };
}
