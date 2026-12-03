import { ForumDiscussionCreatedDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  ForumDiscussionCreatedSubscription,
  ForumDiscussionCreatedSubscriptionVariables,
  NativeForumQuery,
} from '@/core/apollo/generated-v2/graphql-schema';
import createUseSubscriptionToSubEntityHook from '@/core/apollo/subscriptions/useSubscriptionToSubEntity';

/** Upstream's useForumSubscription (16f797efe) on the native forum read: a pushed discussion already listed is merged
 * as upstream did; a new one (FC-D21) does not name its category (Post has no parent field), so the forum is read
 * again. */
export const useForumSubscription = (refetch: () => Promise<unknown>) =>
  createUseSubscriptionToSubEntityHook<
    NonNullable<NativeForumQuery['node']>,
    ForumDiscussionCreatedSubscription,
    ForumDiscussionCreatedSubscriptionVariables
  >({
    subscriptionDocument: ForumDiscussionCreatedDocument,
    getSubscriptionVariables: forum => ({ forum: forum.id }),
    updateSubEntity: (forum, { forumDiscussionCreated }) => {
      if (!forum || !('categories' in forum)) {
        return;
      }
      const discussion = forum.categories
        ?.flatMap(category => category.posts ?? [])
        .find(post => post.id === forumDiscussionCreated.id);
      if (!discussion) {
        void refetch().catch(() => undefined);
        return;
      }
      Object.assign(discussion, forumDiscussionCreated);
    },
  });
