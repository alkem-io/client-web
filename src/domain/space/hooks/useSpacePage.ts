import { type ApolloClient, useApolloClient } from '@apollo/client';
import { useEffect } from 'react';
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
import { useNotServed, useWasNotServed } from '@/core/apollo/v2/readAvailability';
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

type ReloadWaiter = { resolve: () => void; reject: (error: unknown) => void };

/** Each space's tree reload: whether a pass runs, and the callers waiting for the next one. */
const treeReloads = new WeakMap<object, Map<string, { running: boolean; waiting: ReloadWaiter[] }>>();

/**
 * One pass of the post-write reload: one read of the whole tree into the cache, with a request of its own (never
 * joined with one asked for before the write, and cancelled by no reader's refresh). The tree's one writer
 * (spaceTreeLink) answers every older read still in flight with it, so each reader shows it once it lands.
 */
const reloadPass = (client: ApolloClient<object>, space: string) =>
  client.query({
    query: SpaceTreeDocument,
    variables: spaceTreeVariables(space),
    fetchPolicy: 'network-only',
    context: { queryDeduplication: false },
  });

/**
 * Reload a space's tree after a write changed it, and resolve once a pass that started after the call has read it
 * whole into the cache: upstream's `await refetch()` of its own read (16f797efe CalloutFramingFormConnector
 * :148-153). One pass runs per space at a time, so the newest pass is the last to read; a call during it waits for one
 * more pass, which runs even when the earlier one failed. A failed pass rejects only its own callers.
 */
export const reloadSpaceTree = (client: ApolloClient<object>, space: string | undefined): Promise<void> => {
  if (!space) return Promise.resolve();
  const reloads = treeReloads.get(client) ?? new Map<string, { running: boolean; waiting: ReloadWaiter[] }>();
  treeReloads.set(client, reloads);
  const reload = reloads.get(space) ?? { running: false, waiting: [] };
  reloads.set(space, reload);
  const done = new Promise<void>((resolve, reject) => {
    reload.waiting.push({ resolve, reject });
  });
  if (!reload.running) {
    reload.running = true;
    void (async () => {
      while (reload.waiting.length) {
        const callers = reload.waiting.splice(0);
        try {
          await reloadPass(client, space);
          for (const caller of callers) caller.resolve();
        } catch (error) {
          for (const caller of callers) caller.reject(error);
        }
      }
      reload.running = false;
    })();
  }
  return done;
};

/**
 * The page's SPACE TREE (spaces 2026-11-26): one read of the space's subtree that stops at child spaces and templates,
 * shared by every section that shows it (its readers share the one request and its cache). The read answers the whole
 * tree, continued with the same read and `after` while the server has more (spaceTreeLink, S23-LIST-PAGE-500), so every
 * reader sees the whole tree. Until the server serves the read, `notServed` and the tree's sections say "not available
 * yet" in place.
 */
export function useSpaceTree(space: string | undefined) {
  const alreadyRefused = useWasNotServed('tree', space);
  const variables = spaceTreeVariables(space ?? '');
  const prepared = spaceTreeQuery.useResult(space ? variables : undefined);
  const query = useSpaceTreeQuery({ variables, skip: !space || alreadyRefused || !!prepared });
  const { data, error, loading } = prepared ?? query;
  const notServed = useNotServed('tree', space, error);
  const tree = data?.tree ?? undefined;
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
