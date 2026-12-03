import type { ApolloError } from '@apollo/client';
import type { ForumDiscussionCategory } from '@/core/apollo/generated/graphql-schema';
import { useForumPointersQuery, useNativeForumQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { ForumDiscussionCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { isNotServedYet, NativeErrorCode } from '@/core/apollo/hooks/nativeErrorWording';
import { useForumSubscription } from './useForumSubscription';

/** A category's create verdict (setroles forum read: "CREATE" in can.privileges). */
export const CREATE_PRIVILEGE = 'CREATE';

/** Forum category handles are the legacy slugs; the legacy enum is their upper snake case (releases -> RELEASES). */
export const categoryOfHandle = (handle: string): ForumDiscussionCategory =>
  handle.toUpperCase().replace(/-/g, '_') as ForumDiscussionCategory;

export type NativeForumCategory = {
  id: string;
  category: ForumDiscussionCategory;
  archived: boolean;
  canCreate: boolean;
};

export type NativeForumDiscussion = ForumDiscussionCardFragment & { category: ForumDiscussionCategory };

/** A read the server does not serve yet, or answers UNAVAILABLE (setroles: until the forum read-field rows land). */
export const isUnavailableRead = (error: ApolloError | undefined) =>
  isNotServedYet(error) || Boolean(error?.graphQLErrors.some(e => e.extensions?.code === NativeErrorCode.UNAVAILABLE));

// A new discussion is pushed (useForumSubscription); edits, removals and anonymous readers follow this poll, paused while
// the tab is hidden.
const REFRESH_INTERVAL_MS = 30_000;

export const useForumPointers = () => {
  const { data, loading, error } = useForumPointersQuery();
  return {
    forumId: data?.config.pointers.forumSpace ?? undefined,
    releasesCategoryId: data?.config.pointers.releasesCategory ?? undefined,
    loading,
    error,
  };
};

/** `refresh`: this reader polls the forum (the list page); the other readers share its cache. */
export const useNativeForum = ({ refresh = false }: { refresh?: boolean } = {}) => {
  const pointers = useForumPointers();
  const { data, loading, error, refetch, subscribeToMore } = useNativeForumQuery({
    variables: { forum: pointers.forumId ?? '' },
    skip: !pointers.forumId,
    pollInterval: refresh ? REFRESH_INTERVAL_MS : undefined,
    skipPollAttempt: () => document.hidden,
  });
  useForumSubscription(refetch)(data, query => query?.node, subscribeToMore, { skip: !refresh });
  const forum = data?.node?.entityType === 'forum' && 'categories' in data.node ? data.node : undefined;
  const served = forum?.categories ?? [];
  const categories = served.map<NativeForumCategory>(category => ({
    id: category.id,
    category: categoryOfHandle(category.handle),
    archived: Boolean(category.archived),
    canCreate: category.can.privileges.includes(CREATE_PRIVILEGE),
  }));
  const discussions = served.flatMap(category =>
    (category.posts ?? []).map<NativeForumDiscussion>(post => ({
      ...post,
      category: categoryOfHandle(category.handle),
    }))
  );
  const readError = pointers.error ?? error;
  const unavailable = isUnavailableRead(readError) || (!pointers.loading && !pointers.error && !pointers.forumId);
  // Any other failure of the first read is the route's error, as the other native pages (useSpaceExplorer); a failed
  // poll keeps the list it already has and retries on the next interval.
  if (readError && !unavailable && !forum) throw readError;
  return {
    forumId: pointers.forumId,
    releasesCategoryId: pointers.releasesCategoryId,
    unavailable,
    categories,
    activeCategories: categories.filter(category => !category.archived).map(category => category.category),
    discussions,
    loading: pointers.loading || loading,
    refetch,
  };
};
