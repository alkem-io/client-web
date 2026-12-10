import { useV2MyTasksQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useReportedQueryError } from '@/core/apollo/hooks/useReportedQueryError';
import type { MyTaskRow } from '@/crd/components/dashboard/MyTasksBlock';
import { useActivityContinuation } from '@/domain/collaboration/activity/useActivityContinuation';

// Spec 033 US2 (L153): the viewer's open assigned tasks in server order (due first, undated last), a fixed page at a
// time; each next page continues from endCursor and the Query.myTasks field policy appends it (v2TypePolicies).
const PAGE_SIZE = 7;

export function useMyTasks() {
  const { data, error, fetchMore } = useV2MyTasksQuery({ variables: { first: PAGE_SIZE } });
  // A failed read is reported through the shared handler while the block stays hidden, as the other sections are.
  useReportedQueryError(error);
  const connection = data?.myTasks;
  // A refused next page is reported and the rows already shown stay.
  const continuation = useActivityContinuation(connection?.pageInfo, 'myTasks', true, after =>
    fetchMore({ variables: { after } })
  );
  const tasks: MyTaskRow[] = (connection?.edges ?? []).map(({ node }) => ({
    id: node.id,
    name: node.about.displayName ?? undefined,
    spaceName: node.space?.about.displayName ?? undefined,
    href: node.url ?? undefined,
  }));
  return {
    tasks,
    // Show more is a button, so it stays while the server has a next page and a refused one can be retried.
    hasMore: Boolean(connection?.pageInfo.hasNextPage),
    loadingMore: continuation.loadingMore,
    onShowMore: continuation.loadMore,
  };
}
