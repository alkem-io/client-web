import { useCalloutsSetAuthorization } from '@/domain/collaboration/calloutsSet/authorization/useCalloutsSetAuthorization';
import { useSpaceStageRows } from '@/domain/space/hooks/useSpacePage';
import useSpaceTabProvider from '@/domain/space/layout/tabbedLayout/SpaceTabProvider';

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
  const stageId = flowStateForNewCallouts?.id;
  const feed = useSpaceFeed(skip || !stageId ? undefined : calloutsSetId, stageId);

  return {
    callouts: feed.posts,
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
