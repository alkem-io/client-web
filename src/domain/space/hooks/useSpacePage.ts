import { type ApolloClient, type ApolloError, useApolloClient } from '@apollo/client';
import { useEffect, useState } from 'react';
import {
  PostDetailDocument,
  SpacePageDocument,
  SpaceTreeDocument,
  useSpacePageQuery,
  useSpacePageWithPostQuery,
  useSpaceTreeQuery,
  useSpaceVirtualContributorsQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { SpaceTreeQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { isNotServedYet, useNotServed, useWasNotServed } from '@/core/apollo/v2/readAvailability';
import { compareIds } from '@/core/utils/sortBySortOrder';
import type { SidebarWidgetId } from '@/crd/components/space/settings/SpaceSettingsLayoutView.types';
import {
  type SpacePageNeed,
  spacePageQuery,
  spacePageVariables,
  spaceTreeQuery,
  spaceTreeVariables,
} from './spacePageQueries';

export { type SpacePageNeed, spacePageVariables, spaceTreeVariables } from './spacePageQueries';

// One size per list, changed later on its own (S23-LIST-PAGE-500; 021 data-model.md "Documents").
export const MEMBERS_FIRST = 500;

/** Continuation pages already asked for, by read, subject and cursor: each is sent once, whichever reader asks first. */
const continuations = new WeakMap<object, Set<string>>();

/** Claim a cursor once in this Apollo scope, returning the release used after a retryable failure. */
const claimContinuation = (client: object, read: string, subject: string, cursor: string) => {
  const key = `${read} ${subject} ${cursor}`;
  const fetched = continuations.get(client) ?? new Set<string>();
  if (fetched.has(key)) return undefined;
  fetched.add(key);
  continuations.set(client, fetched);
  return () => fetched.delete(key);
};

/** Each reload of a space's tree starts a new generation: a continuation page asked for before it is dropped. */
const treeGenerations = new WeakMap<object, Map<string, number>>();
const treeGeneration = (client: object, space: string) => treeGenerations.get(client)?.get(space) ?? 0;

/**
 * Reload a space's tree after a write changed it, and resolve once the whole tree is back in the cache: page one is
 * read again and continued to its end here (S23-LIST-PAGE-500); a continuation a reader asked for before the reload
 * is dropped when it lands.
 */
export const reloadSpaceTree = async (client: ApolloClient<object>, space: string | undefined) => {
  if (!space) return;
  const generations = treeGenerations.get(client) ?? new Map<string, number>();
  const generation = treeGeneration(client, space) + 1;
  generations.set(space, generation);
  treeGenerations.set(client, generations);
  const fetched = continuations.get(client);
  if (fetched) for (const key of [...fetched]) if (key.startsWith(`tree ${space} `)) fetched.delete(key);
  const variables = spaceTreeVariables(space);
  // Assembled outside the cache and written once, whole: the readers never see page one alone, so none of them
  // continues it a second time.
  // Never joined with a reader's request still in flight: that one was asked for before the write.
  const fresh = { fetchPolicy: 'no-cache', context: { queryDeduplication: false } } as const;
  const first = await client.query({ query: SpaceTreeDocument, variables, ...fresh });
  let whole = first.data.tree;
  let after = whole?.pageInfo.hasNextPage ? whole.pageInfo.endCursor : undefined;
  while (whole && after) {
    const next = await client.query({
      query: SpaceTreeDocument,
      variables: { ...variables, after },
      ...fresh,
    });
    if (!next.data.tree || treeGeneration(client, space) !== generation) return;
    whole = appendPage(whole, next.data.tree);
    after = next.data.tree.pageInfo.hasNextPage ? next.data.tree.pageInfo.endCursor : undefined;
  }
  if (treeGeneration(client, space) !== generation) return;
  client.writeQuery<SpaceTreeQuery>({ query: SpaceTreeDocument, variables, data: { ...first.data, tree: whole } });
};

/**
 * The page's SPACE TREE (spaces 2026-11-26): one read of the space's subtree that stops at child spaces and templates,
 * shared by every section that shows it (its readers share the one request and its
 * cache). It is continued with the same read and `after`, appended to the stored list while the server has more, with
 * no control (S23-LIST-PAGE-500), so every reader sees the whole tree. Until the server serves the read, `notServed`
 * and the tree's sections say "not available yet" in place.
 */
export function useSpaceTree(space: string | undefined) {
  const client = useApolloClient();
  const [failedPage, setFailedPage] = useState<{ client: object; space: string; error: ApolloError }>();
  const alreadyRefused = useWasNotServed('tree', space);
  const variables = spaceTreeVariables(space ?? '');
  const prepared = spaceTreeQuery.useResult(space ? variables : undefined);
  const query = useSpaceTreeQuery({ variables, skip: !space || alreadyRefused || !!prepared });
  const { data, error: firstPageError, loading, fetchMore } = prepared ?? query;
  const error =
    firstPageError ?? (failedPage?.client === client && failedPage.space === space ? failedPage.error : undefined);
  const notServed = useNotServed('tree', space, error);
  const tree = data?.tree ?? undefined;
  const endCursor = tree?.pageInfo.hasNextPage ? tree.pageInfo.endCursor : undefined;
  useEffect(() => {
    if (!space || !endCursor || error || notServed) return;
    const release = claimContinuation(client, 'tree', space, endCursor);
    if (!release) return;
    const generation = treeGeneration(client, space);
    void fetchMore({
      variables: { ...spaceTreeVariables(space), after: endCursor },
      // A page asked for before a reload (reloadSpaceTree) belongs to the old tree: it is dropped.
      updateQuery: (previous, { fetchMoreResult }) =>
        treeGeneration(client, space) !== generation
          ? previous
          : {
              ...previous,
              tree: fetchMoreResult.tree && appendPage(previous.tree, fetchMoreResult.tree),
            },
    }).catch((error: ApolloError) => {
      if (!isNotServedYet(error)) release();
      setFailedPage({ client, space, error });
    });
  }, [client, space, endCursor, error, notServed, fetchMore]);
  if (error && !notServed) throw error;
  return { tree, error, notServed, loading: loading && !notServed };
}

/**
 * The space's virtual contributors (the members reader), a read of its own: `members` is undefined until it arrives,
 * continued with `after` while the server has more (merged by the members field policy; S23-LIST-PAGE-500), and while
 * the server does not serve it the widget says "not available yet" in place.
 */
export function useSpaceVirtualContributors(space: string | undefined) {
  const client = useApolloClient();
  const alreadyRefused = useWasNotServed('vcs', space);
  const { data, error, fetchMore } = useSpaceVirtualContributorsQuery({
    variables: { space: space ?? '', membersFirst: MEMBERS_FIRST },
    skip: !space || alreadyRefused,
  });
  const notServed = useNotServed('vcs', space, error);
  const members = data?.members;
  const endCursor = members?.pageInfo.hasNextPage ? members.pageInfo.endCursor : undefined;
  useEffect(() => {
    if (!space || !endCursor || !claimContinuation(client, 'vcs', space, endCursor)) return;
    void fetchMore({ variables: { after: endCursor } });
  }, [client, space, endCursor, fetchMore]);
  return { members, notServed };
}

/**
 * The page's one request (021 FR-005): every page action sends one SpacePage carrying exactly the needs the
 * cache does not hold yet, so a tab switch never re-reads the Space document and a cached list is never re-sent.
 * A cold post URL carries its post in the same request (SpacePageWithPost).
 */
export function useSpacePageLoad(
  space: string | undefined,
  needs: readonly SpacePageNeed[],
  /** The post a post, response, task or event URL opens: D1's node, or its parent (D2 SpacePageWithPost). */
  post?: string
) {
  const { cache } = useApolloClient();
  const missing = space
    ? needs.filter(need => !cache.readQuery({ query: SpacePageDocument, variables: spacePageVariables(space, [need]) }))
    : [];
  const postMissing = Boolean(
    space && post && !cache.readQuery({ query: PostDetailDocument, variables: { id: post } })
  );
  const variables = spacePageVariables(space ?? '', missing);
  const prepared = spacePageQuery.useResult(space && !postMissing ? spacePageVariables(space, needs) : undefined);
  const page = useSpacePageQuery({ variables, skip: !!prepared || postMissing || missing.length === 0 });
  const withPost = useSpacePageWithPostQuery({ variables: { ...variables, post: post ?? '' }, skip: !postMissing });
  const error = prepared?.error ?? page.error ?? withPost.error;
  if (error) throw error;
}

/** One need's part of the page, read from the cache the page's load fills; undefined until it arrives. */
export const useSpacePageData = (space: string | undefined, need: SpacePageNeed) =>
  useSpacePageQuery({
    variables: spacePageVariables(space ?? '', [need]),
    skip: !space,
    fetchPolicy: 'cache-only',
  }).data;

type TreeNode = NonNullable<SpaceTreeQuery['tree']>['edges'][number]['node'];

/** A tree row that is a post: `contentKind` is the Post arm's own field (no __typename discrimination). */
export const isPostNode = <N extends object>(node: N): node is Extract<N, { contentKind: string }> =>
  'contentKind' in node;

/** A tree row that is a subspace: `isContentPublic` is the Space arm's own field among the tree's rows. */
export const isSubspaceNode = <N extends object>(node: N): node is Extract<N, { isContentPublic: boolean }> =>
  'isContentPublic' in node;

type TreeRows = { edges: ReadonlyArray<{ node: TreeNode }> } | null | undefined;

/** The space's own posts from its tree (depth 1: no parentPost), in their designed order (MANUAL: sortOrder). */
export const treePosts = (tree: TreeRows) =>
  (tree?.edges ?? [])
    .map(edge => edge.node)
    .filter(isPostNode)
    .filter(post => !post.parentPost)
    .sort((a, b) => a.sortOrder - b.sortOrder);

/** One post's responses, tasks or form responses: its child posts in the space tree (depth 2), in their designed order. */
export const treeResponses = (tree: TreeRows, postId: string) =>
  (tree?.edges ?? [])
    .map(edge => edge.node)
    .filter(isPostNode)
    .filter(row => row.parentPost?.id === postId)
    .sort((a, b) => a.sortOrder - b.sortOrder);

/**
 * One post's responses from the page's space tree (no request of their own): `responses` is undefined until the tree
 * has arrived, `complete` once its last page has, `notServed` while the server does not serve the tree read yet.
 */
export const usePostResponses = (space: string | undefined, postId: string | undefined) => {
  const { tree, notServed } = useSpaceTree(space);
  return {
    responses: tree && postId ? treeResponses(tree, postId) : undefined,
    complete: Boolean(tree && !tree.pageInfo.hasNextPage),
    notServed,
  };
};

// English standard collation uses the Unicode root ordering. Fix the locale for every viewer (FC-S2).
const subspaceNames = new Intl.Collator('en');
const utf8 = new TextEncoder();

function compareSubspaceNames(a: string | null | undefined, b: string | null | undefined) {
  if (a === b) return 0;
  if (a == null || b == null) return Number(a == null) - Number(b == null);
  const order = subspaceNames.compare(a, b);
  if (order) return order;

  // D8's deterministic ICU collation compares the original UTF-8 bytes when ICU considers two names equal.
  const left = utf8.encode(a);
  const right = utf8.encode(b);
  const length = Math.min(left.length, right.length);
  for (let index = 0; index < length; index++) {
    const byteOrder = left[index] - right[index];
    if (byteOrder) return byteOrder;
  }
  return left.length - right.length;
}

/** The complete tree's direct children in the owning space's order (FC-S2). */
export const treeSubspaces = (tree: SpaceTreeQuery['tree'] | undefined, customOrder: boolean) => {
  if (!tree || tree.pageInfo.hasNextPage) return undefined;
  return tree.edges
    .map(edge => edge.node)
    .filter(isSubspaceNode)
    .sort((a, b) => {
      if (customOrder || (a.pinned && b.pinned)) {
        return (
          (a.subspaceSortOrder ?? Number.MAX_SAFE_INTEGER) - (b.subspaceSortOrder ?? Number.MAX_SAFE_INTEGER) ||
          compareIds(a.id, b.id)
        );
      }
      if (a.pinned) return -1;
      if (b.pinned) return 1;
      return compareSubspaceNames(a.about.displayName, b.about.displayName) || compareIds(a.id, b.id);
    });
};

/** A continuation page appended to the stored list (subtree has no cache merge; useSpaceExplorer appends the same way). */
export const appendPage = <C extends { edges: readonly unknown[] }>(previous: C | null | undefined, next: C): C => ({
  ...next,
  edges: [...(previous?.edges ?? []), ...next.edges],
});

type StageRef = { id: string; sortOrder: number };

/** Stages in their designed order, sortOrder then id (021 FR-006). */
export const orderedStages = <S extends StageRef>(stages: readonly S[] | null | undefined): S[] =>
  [...(stages ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));

type StageSettings = {
  protected?: boolean;
  visible?: boolean;
  sidebar?: SidebarWidgetId[];
  allow_new_posts?: boolean;
  description_display_mode?: 'collapsed' | 'expanded';
  show_publish_details?: boolean;
};

/** The registered keys of core.stage (021 FR-006). */
export const stageSettings = (settings: unknown) => (settings as StageSettings | null | undefined) ?? {};
