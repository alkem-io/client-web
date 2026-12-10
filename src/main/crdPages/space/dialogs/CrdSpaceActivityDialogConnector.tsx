import { useTranslation } from 'react-i18next';
import { useNativeConfigurationQuery, useSpaceRecentActivityQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useReportedQueryError } from '@/core/apollo/hooks/useReportedQueryError';
import { ActivityDialog } from '@/crd/components/dashboard/ActivityDialog';
import { ActivityFeed } from '@/crd/components/dashboard/ActivityFeed';
import { useActivityContinuation } from '@/domain/collaboration/activity/useActivityContinuation';
import { useActivityOnCollaborationSubscription } from '@/domain/collaboration/activity/useActivityLogOnCollaboration/useActivityOnCollaboration';
import {
  mapNativeActivityToFeedItems,
  WHITEBOARD_CONTENT_MODIFIED_ACTIVITY,
} from '../../dashboard/dashboardDataMappers';

type CrdSpaceActivityDialogConnectorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spaceId: string | undefined;
};

export function CrdSpaceActivityDialogConnector({ open, onOpenChange, spaceId }: CrdSpaceActivityDialogConnectorProps) {
  const { t } = useTranslation('crd-space');
  const { t: tMain } = useTranslation();
  const skip = !open || !spaceId;
  const config = useNativeConfigurationQuery({ skip }).data?.config;
  const types = config?.activityKinds
    .map(kind => kind.type)
    .filter(type => type !== WHITEBOARD_CONTENT_MODIFIED_ACTIVITY);
  const { data, error, loading, fetchMore, subscribeToMore } = useSpaceRecentActivityQuery({
    variables: { space: spaceId ?? '', types },
    skip: skip || !types,
    // Comment text comes with the page, so each opening reads it again and shows edits made since the last one.
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });
  useActivityOnCollaborationSubscription(spaceId ?? '', { types })(
    data,
    activity => activity?.spaceActivity.edges,
    // @ts-expect-error react-18 (upstream useActivityOnCollaboration)
    subscribeToMore
  );
  useReportedQueryError(error);

  const items = mapNativeActivityToFeedItems(data?.spaceActivity.edges.map(edge => edge.node) ?? [], tMain);
  const continuation = useActivityContinuation(data?.spaceActivity.pageInfo, spaceId ?? '', !skip, after =>
    fetchMore({ variables: { after } })
  );

  return (
    <ActivityDialog open={open} onClose={() => onOpenChange(false)} title={t('activity.dialogTitle')}>
      <ActivityFeed
        variant="spaces"
        feedId="dialog-space-activity"
        title=""
        items={items}
        loading={!config || (loading && items.length === 0)}
        spaceFilter="all"
        spaceFilterOptions={[]}
        onSpaceFilterChange={() => {}}
        hasMore={continuation.hasMore}
        loadingMore={continuation.loadingMore}
        onLoadMore={continuation.loadMore}
        embedded={true}
      />
    </ActivityDialog>
  );
}
