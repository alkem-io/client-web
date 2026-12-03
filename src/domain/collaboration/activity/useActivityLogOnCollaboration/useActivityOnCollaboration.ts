import { ActivityCreatedDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  ActivityCreatedSubscription,
  ActivityCreatedSubscriptionVariables,
  SpaceRecentActivityQuery,
} from '@/core/apollo/generated-v2/graphql-schema';
import createUseSubscriptionToSubEntityHook from '@/core/apollo/subscriptions/useSubscriptionToSubEntity';

/** Upstream's live half of useActivityOnCollaboration (16f797efe): a new activity of the space or subspace, or of one
 * of its children, goes on top of the open feed. A native space has no collaboration wrapper: the scope is the space. */
export const useActivityOnCollaborationSubscription = (scope: string, { types }: { types?: string[] }) =>
  createUseSubscriptionToSubEntityHook<
    SpaceRecentActivityQuery['spaceActivity']['edges'],
    ActivityCreatedSubscription,
    ActivityCreatedSubscriptionVariables
  >({
    subscriptionDocument: ActivityCreatedDocument,
    getSubscriptionVariables: () => ({ scope, types }),
    updateSubEntity: (subEntity, { activityCreated }) => {
      if (!subEntity) {
        return;
      }

      // A pushed activity has no page cursor; the feed continues from its pageInfo.endCursor.
      subEntity.unshift({ cursor: '', node: activityCreated });
    },
  });
