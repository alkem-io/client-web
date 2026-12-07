import { ApolloClient, ApolloLink, ApolloProvider, Observable, type Operation, useApolloClient } from '@apollo/client';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import { Error40XBoundary } from '@/core/40XErrorHandler/ErrorBoundary';
import { SpaceStageFeedDocument, SpaceTreeDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { SpaceTreeQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { dropCachedQueries } from '@/core/apollo/utils/dropCachedQueries';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { spaceTreeLink } from '@/core/apollo/v2/spaceTreeLink';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { nativePost, treeOf } from '@/main/crdPages/space/dataMappers/nativePostFixtures.test-utils';
import { refreshSpacePostWindows } from './spacePostWindows';
import {
  reloadSpaceTree,
  type SpacePageNeed,
  spaceTreeVariables,
  treePosts,
  useSpacePageData,
  useSpacePageLoad,
  useSpaceStageRows,
  useSpaceTree,
  useSpaceVirtualContributors,
} from './useSpacePage';

const space = (withSpace: boolean) => ({
  __typename: 'Space',
  id: 'space',
  entityType: 'space',
  ...(withSpace && {
    handle: 'space',
    url: '/space',
    depth: 0,
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    tags: [],
    isContentPublic: true,
    settings: null,
    videoCallUrl: null,
    memberCount: null,
    storage: null,
    about: {
      __typename: 'About',
      displayName: 'Space',
      tagline: null,
      description: null,
      location: null,
      ...aboutFacetFixture(),
    },
    guidelines: null,
    applicationForm: null,
    host: null,
    leads: [],
    stages: [],
    currentStage: null,
    membership: null,
    parent: null,
    entitlements: [],
    can: {
      __typename: 'SpaceCan',
      ...Object.fromEntries(
        [
          'read',
          'update',
          'delete',
          'archive',
          'createPost',
          'createEvent',
          'createSubspace',
          'createDocument',
          'invite',
          'manageMembers',
          'manageTemplates',
          'upload',
          'readActivity',
          'saveAsTemplate',
          'join',
          'apply',
        ].map(flag => [flag, false])
      ),
    },
  }),
});
// The space tree: one post with one response (depth 2) and one child-space face row.
const treeRow = (id: string, parentPost: string | null, sortOrder: number) =>
  nativePost(id, { sortOrder, parentPost: parentPost ? { __typename: 'Post', id: parentPost } : null });
const tree = treeOf([treeRow('r1', 'p1', 0), treeRow('p1', null, 0)]);
const vc = (id: string) => ({
  __typename: 'Member',
  id: `m-${id}`,
  actor: {
    __typename: 'GenericActor',
    id,
    actorType: 'virtual_contributor',
    url: `/vc/${id}`,
    about: { ...aboutFacetFixture(), __typename: 'About', displayName: id },
  },
});
const members = (ids: string[], hasNextPage: boolean) => ({
  __typename: 'MemberConnection',
  edges: ids.map(id => ({ __typename: 'MemberEdge', cursor: `c-${id}`, node: vc(id) })),
  pageInfo: { __typename: 'PageInfo', hasNextPage, endCursor: hasNextPage ? `c-${ids[ids.length - 1]}` : null },
});
// The server's refusal of a read it does not serve yet: its schema validation (no field path).
const SCHEMA = {
  errors: [
    { message: 'Unknown argument "stopAt"', extensions: { code: 'VALIDATION' }, locations: [{ line: 1, column: 1 }] },
  ],
};
const post = {
  __typename: 'Post',
  entityType: 'post',
  ...nativePost('p1'),
  space: { __typename: 'Space', id: 'space', url: '/space' },
};

/** The server: `served` names the reads it answers; every other read is refused as not served. */
function setup({
  served = ['SpaceTree', 'SpaceVirtualContributors'],
  treeFailure,
}: {
  served?: string[];
  treeFailure?: 'first' | 'continuation';
} = {}) {
  const sent: Operation[] = [];
  const stageRows = new Map<string, string[]>();
  let activeTreeFailure = treeFailure;
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: ApolloLink.from([
      spaceTreeLink,
      new ApolloLink(
        operation =>
          new Observable(observer => {
            sent.push(operation);
            const v = operation.variables;
            const name = operation.operationName;
            if (name === 'SpacePage') observer.next({ data: { ...(v.withSpace && { node: space(true) }) } });
            else if (name === 'SpacePageWithPost') {
              observer.next({
                data: { ...(v.withSpace && { node: space(true) }), post: { ...post, parentPost: null } },
              });
            } else if (!served.includes(name)) observer.next(SCHEMA);
            else if (name === 'SpaceStageFeed') {
              const ids = stageRows.get(v.stage) ?? [];
              observer.next({
                data: {
                  spacePosts: {
                    __typename: 'PostConnection',
                    edges: ids.map((id, sortOrder) => ({
                      __typename: 'PostEdge',
                      cursor: id,
                      node: { __typename: 'Post', id, sortOrder },
                    })),
                    pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: ids.at(-1) ?? null },
                    ...(v.withTags && { tagCounts: [] }),
                  },
                },
              });
            } else if (name === 'SpaceTree') {
              if (activeTreeFailure === (v.after ? 'continuation' : 'first')) {
                observer.next({
                  errors: [{ message: 'Tree resolver failed', path: ['tree'], extensions: { code: 'UNAVAILABLE' } }],
                });
              } else {
                observer.next({
                  data: { tree: v.after ? treeOf([treeRow('p2', null, 1)]) : { ...tree, pageInfo: page } },
                });
              }
            } else observer.next({ data: { members: v.after ? members(['vc2'], false) : members(['vc1'], true) } });
            observer.complete();
          })
      ),
    ]),
  });
  // The first tree page has a next page unless a test reads a single-page tree.
  let page = { __typename: 'PageInfo', hasNextPage: false, endCursor: null as string | null };
  const wrapper = ({ children: content }: PropsWithChildren) => (
    <ApolloProvider client={client}>{content}</ApolloProvider>
  );
  return {
    client,
    sent,
    stageRows,
    wrapper,
    recoverTree: () => {
      activeTreeFailure = undefined;
    },
    continuedTree: () => {
      page = { __typename: 'PageInfo', hasNextPage: true, endCursor: 'cursor-p1' };
    },
  };
}

describe('active Space feed freshness', () => {
  test('shows cached rows on remount and reads only the visible feed on return to the foreground', async () => {
    const app = setup({ served: ['SpaceStageFeed'] });
    const open = () => renderHook(() => useSpaceStageRows('space', 'stage-a', false, true), { wrapper: app.wrapper });
    app.stageRows.set('stage-a', ['first']);
    const initial = open();
    await waitFor(() => expect(initial.result.current.posts.map(post => post.id)).toEqual(['first']));
    initial.unmount();
    app.stageRows.set('stage-a', ['first', 'remote']);
    const revisited = open();
    expect(revisited.result.current.posts.map(post => post.id)).toEqual(['first']);
    await waitFor(() => expect(revisited.result.current.posts.map(post => post.id)).toEqual(['first', 'remote']));
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    try {
      app.stageRows.set('stage-a', ['remote', 'first']);
      act(() => document.dispatchEvent(new Event('visibilitychange')));
      expect(app.sent).toHaveLength(2);
      visibility.mockReturnValue('visible');
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await waitFor(() => expect(revisited.result.current.posts.map(post => post.id)).toEqual(['remote', 'first']));
      expect(app.sent).toHaveLength(3);
      expect(app.sent[2].variables).toMatchObject({ stage: 'stage-a', withNavigation: false, withTags: true });
    } finally {
      visibility.mockRestore();
      revisited.unmount();
      app.client.stop();
    }
  });

  test('invalidates old and new stage windows and refetches only the mounted affected window', async () => {
    const { client, sent, stageRows } = setup({ served: ['SpaceStageFeed'] });
    const variables = (space: string, stage?: string) => ({ space, stage, first: 100 });
    const read = (space: string, stage?: string) =>
      client.readQuery({ query: SpaceStageFeedDocument, variables: variables(space, stage) });
    stageRows.set('source', ['moved']);
    stageRows.set('target', ['existing']);
    for (const [space, stage] of [
      ['space', 'source'],
      ['space', 'target'],
      ['space', undefined],
      ['space', 'untouched'],
      ['other-space', 'target'],
    ] as const) {
      await client.query({ query: SpaceStageFeedDocument, variables: variables(space, stage) });
    }
    const observe = client.watchQuery({ query: SpaceStageFeedDocument, variables: variables('space', 'target') });
    const watch = observe.subscribe(() => undefined);
    await waitFor(() => expect(observe.getCurrentResult().data?.spacePosts.edges).toHaveLength(1));
    try {
      stageRows.set('target', ['moved', 'existing']);
      await refreshSpacePostWindows(client, 'space', new Set(['source', 'target']));
      expect(sent).toHaveLength(6);
      expect(sent[5].variables.stage).toBe('target');
      expect(read('space', 'source')).toBeNull();
      expect(read('space')).toBeNull();
      expect(read('space', 'untouched')).toBeTruthy();
      expect(read('other-space', 'target')).toBeTruthy();
      expect(observe.getCurrentResult().data.spacePosts.edges.map(edge => edge.node.id)).toEqual(['moved', 'existing']);
    } finally {
      watch.unsubscribe();
      client.stop();
    }
  });
});

const names = (sent: Operation[]) => sent.map(operation => operation.operationName);

describe('useSpacePageLoad (021 FR-003/FR-005)', () => {
  test('a page action sends one SpacePage for the Space document, and nothing once it is cached', async () => {
    const { sent, wrapper } = setup();
    const { rerender } = renderHook(
      ({ needs }: { needs: SpacePageNeed[] }) => {
        useSpacePageLoad('space', needs);
        return useSpacePageData('space', 'space');
      },
      { wrapper, initialProps: { needs: ['space'] } }
    );
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent.map(operation => [operation.operationName, operation.variables])).toEqual([
      ['SpacePage', { space: 'space', withSpace: true }],
    ]);
    rerender({ needs: ['space'] });
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(sent).toHaveLength(1);
  });

  test('a cold post URL carries its post in the same request (SpacePageWithPost), and nothing once both are cached', async () => {
    const { sent, wrapper } = setup();
    const { result, rerender } = renderHook(
      () => {
        useSpacePageLoad('space', ['space'], 'p1');
        return useSpacePageData('space', 'space');
      },
      { wrapper }
    );
    await waitFor(() => expect(result.current?.node).toBeDefined());
    expect(sent.map(operation => [operation.operationName, operation.variables])).toEqual([
      ['SpacePageWithPost', { space: 'space', withSpace: true, post: 'p1' }],
    ]);
    rerender();
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(sent).toHaveLength(1);
  });
});

describe('useSpaceTree (spaces 2026-11-26: the page reads its SPACE TREE)', () => {
  test('tree consumers share a single SpaceTree and the index keeps direct posts only', async () => {
    const { sent, wrapper } = setup();
    const { result } = renderHook(() => ({ tree: useSpaceTree('space-tree'), other: useSpaceTree('space-tree') }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.tree.tree).toBeDefined());
    expect(sent.map(operation => [operation.operationName, operation.variables])).toEqual([
      ['SpaceTree', spaceTreeVariables('space-tree')],
    ]);
    expect(treePosts(result.current.tree.tree).map(post => post.id)).toEqual(['p1']);
    expect(result.current.other.tree?.pageInfo.hasNextPage).toBe(false);
    expect(result.current.tree.notServed).toBe(false);
  });

  test('the tree continues itself once per cursor, whichever reader asks, and every reader sees the whole tree', async () => {
    const { sent, wrapper, continuedTree } = setup();
    continuedTree();
    const { result } = renderHook(
      () => ({ feed: useSpaceTree('space-continued'), index: useSpaceTree('space-continued') }),
      { wrapper }
    );
    await waitFor(() => expect(treePosts(result.current.index.tree).map(post => post.id)).toEqual(['p1', 'p2']));
    expect(sent.map(operation => [operation.operationName, operation.variables])).toEqual([
      ['SpaceTree', spaceTreeVariables('space-continued')],
      ['SpaceTree', { ...spaceTreeVariables('space-continued'), after: 'cursor-p1' }],
    ]);
  });

  test('a reload after a write resolves once every reader shows the whole tree again', async () => {
    const { sent, wrapper, continuedTree } = setup();
    continuedTree();
    const { result } = renderHook(() => ({ tree: useSpaceTree('space-reload'), client: useApolloClient() }), {
      wrapper,
    });
    await waitFor(() => expect(treePosts(result.current.tree.tree).map(post => post.id)).toEqual(['p1', 'p2']));
    expect(result.current.tree.tree?.pageInfo.hasNextPage).toBe(false);
    await act(async () => {
      await reloadSpaceTree(result.current.client, 'space-reload');
    });
    expect(treePosts(result.current.tree.tree).map(post => post.id)).toEqual(['p1', 'p2']);
    expect(sent.map(operation => operation.variables.after)).toEqual([undefined, 'cursor-p1', undefined, 'cursor-p1']);
  });

  test.each(['alone', 'with a membership refresh joined to it during the reload'] as const)(
    'a pull to refresh asked for before the write never lands after the reload (%s)',
    async refresh => {
      const pending: ((data: unknown) => void)[] = [];
      const client = new ApolloClient({
        cache: createV2Cache(),
        link: ApolloLink.from([
          spaceTreeLink,
          new ApolloLink(
            () =>
              new Observable(observer => {
                const answer = (data: unknown) => {
                  observer.next({ data: data as Record<string, unknown> });
                  observer.complete();
                };
                if (pending.length === 0) answer({ tree: treeOf([treeRow('p-loaded', null, 0)]) });
                pending.push(answer);
              })
          ),
        ]),
      });
      const wrapper = ({ children: content }: PropsWithChildren) => (
        <ApolloProvider client={client}>{content}</ApolloProvider>
      );
      const { result } = renderHook(() => useSpaceTree('space-refresh'), { wrapper });
      await waitFor(() => expect(treePosts(result.current.tree).map(post => post.id)).toEqual(['p-loaded']));
      // A pull to refresh asks before the write; its answer is held.
      act(() => {
        void client.refetchQueries({ include: 'active' });
      });
      await waitFor(() => expect(pending).toHaveLength(2));
      let reloaded: Promise<void> | undefined;
      act(() => {
        reloaded = reloadSpaceTree(client, 'space-refresh');
      });
      await waitFor(() => expect(pending).toHaveLength(3));
      if (refresh !== 'alone') {
        // The membership refresh empties the cache and refetches the reader: Apollo joins it to the held request.
        act(() => {
          void client.refetchQueries({ include: 'active', updateCache: dropCachedQueries });
        });
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      await act(async () => {
        pending[2]?.({ tree: treeOf([treeRow('p-after-write', null, 0)]) });
        await reloaded;
      });
      expect(treePosts(result.current.tree).map(post => post.id)).toEqual(['p-after-write']);
      await act(async () => {
        pending[1]?.({ tree: treeOf([treeRow('p-before-write', null, 0)]) });
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      expect(treePosts(result.current.tree).map(post => post.id)).toEqual(['p-after-write']);
    }
  );

  test.each(['a pull to refresh', 'a membership refresh'] as const)(
    '%s that fails after the reload read never strands the reload or the queued write',
    async refresh => {
      const pending: { answer: (data: unknown) => void; fail: (error: Error) => void }[] = [];
      const client = new ApolloClient({
        cache: createV2Cache(),
        link: ApolloLink.from([
          spaceTreeLink,
          new ApolloLink(
            () =>
              new Observable(observer => {
                const answer = (data: unknown) => {
                  observer.next({ data: data as Record<string, unknown> });
                  observer.complete();
                };
                if (pending.length === 0) answer({ tree: treeOf([treeRow('p-loaded', null, 0)]) });
                pending.push({ answer, fail: error => observer.error(error) });
              })
          ),
        ]),
      });
      // An active reader of the tree, as on screen.
      const reader = client
        .watchQuery({ query: SpaceTreeDocument, variables: spaceTreeVariables('space-stranded') })
        .subscribe({ error: () => undefined });
      await waitFor(() => expect(pending).toHaveLength(1));
      const first = reloadSpaceTree(client, 'space-stranded').then(() => 'resolved');
      await waitFor(() => expect(pending).toHaveLength(2));
      void client
        .refetchQueries(
          refresh === 'a pull to refresh'
            ? { include: 'active' }
            : { include: 'active', updateCache: dropCachedQueries }
        )
        .catch(() => undefined);
      await waitFor(() => expect(pending).toHaveLength(3));
      const second = reloadSpaceTree(client, 'space-stranded').then(() => 'resolved');
      pending[1]?.answer({ tree: treeOf([treeRow('p-after-first-write', null, 0)]) });
      pending[2]?.fail(new Error('Refresh failed'));
      // The queued write's pass reads once the first pass has its answer.
      await waitFor(() => expect(pending).toHaveLength(4));
      pending[3]?.answer({ tree: treeOf([treeRow('p-after-both', null, 0)]) });
      expect(await Promise.all([first, second])).toEqual(['resolved', 'resolved']);
      reader.unsubscribe();
    }
  );

  test('a write during a reload waits for one more pass, and both writers resolve once it has read', async () => {
    const pending: ((data: unknown) => void)[] = [];
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: ApolloLink.from([
        spaceTreeLink,
        new ApolloLink(
          () =>
            new Observable(observer => {
              pending.push(data => {
                observer.next({ data: data as Record<string, unknown> });
                observer.complete();
              });
            })
        ),
      ]),
    });
    const settled: string[] = [];
    const first = reloadSpaceTree(client, 'space-again').then(() => settled.push('first'));
    await waitFor(() => expect(pending).toHaveLength(1));
    const second = reloadSpaceTree(client, 'space-again').then(() => settled.push('second'));
    // One pass at a time: the second write's read waits for the first pass, so it is the last to land.
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(pending).toHaveLength(1);
    pending[0]?.({ tree: treeOf([treeRow('p-before-second-write', null, 0)]) });
    await waitFor(() => expect(pending).toHaveLength(2));
    expect(settled).toEqual(['first']);
    pending[1]?.({ tree: treeOf([treeRow('p-after-both', null, 0)]) });
    await Promise.all([first, second]);
    expect(settled).toEqual(['first', 'second']);
    const cached = client.readQuery<SpaceTreeQuery>({
      query: SpaceTreeDocument,
      variables: spaceTreeVariables('space-again'),
    });
    expect(treePosts(cached?.tree ?? undefined).map(post => post.id)).toEqual(['p-after-both']);
  });

  test("a failed pass rejects its own writer and still runs the newer write's pass", async () => {
    const pending: { answer: (data: unknown) => void; fail: (error: Error) => void }[] = [];
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: ApolloLink.from([
        spaceTreeLink,
        new ApolloLink(
          () =>
            new Observable(observer => {
              pending.push({
                answer: data => {
                  observer.next({ data: data as Record<string, unknown> });
                  observer.complete();
                },
                fail: error => observer.error(error),
              });
            })
        ),
      ]),
    });
    const first = reloadSpaceTree(client, 'space-failed').then(
      () => 'resolved',
      () => 'rejected'
    );
    await waitFor(() => expect(pending).toHaveLength(1));
    const second = reloadSpaceTree(client, 'space-failed').then(
      () => 'resolved',
      () => 'rejected'
    );
    pending[0]?.fail(new Error('Network down'));
    await waitFor(() => expect(pending).toHaveLength(2));
    pending[1]?.answer({ tree: treeOf([treeRow('p-after-write', null, 0)]) });
    expect(await Promise.all([first, second])).toEqual(['rejected', 'resolved']);
  });

  test.each([
    ['vanishes between pages', { tree: null }, 'The space tree changed while it was read'],
    [
      'repeats its cursor',
      { tree: treeOf([treeRow('p2', null, 1)], true, 'cursor-p1') },
      'The space tree cursor did not advance',
    ],
  ])('a tree that %s fails the read, never answering part of it', async (_case, secondPage, message) => {
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: ApolloLink.from([
        spaceTreeLink,
        new ApolloLink(
          operation =>
            new Observable(observer => {
              const timer = setTimeout(() => {
                observer.next({
                  data: operation.variables.after
                    ? secondPage
                    : {
                        tree: {
                          ...tree,
                          pageInfo: { __typename: 'PageInfo', hasNextPage: true, endCursor: 'cursor-p1' },
                        },
                      },
                });
                observer.complete();
              }, 0);
              return () => clearTimeout(timer);
            })
        ),
      ]),
    });
    await expect(
      client.query({ query: SpaceTreeDocument, variables: spaceTreeVariables('space-partial') })
    ).rejects.toThrow(message);
    expect(client.readQuery({ query: SpaceTreeDocument, variables: spaceTreeVariables('space-partial') })).toBeNull();
  });

  test('a tree the server does not serve yet is notServed, asked once and never re-sent', async () => {
    const { sent, wrapper } = setup({ served: [] });
    const { result, unmount } = renderHook(() => useSpaceTree('space-not-served'), { wrapper });
    await waitFor(() => expect(result.current.notServed).toBe(true));
    expect(result.current.tree).toBeUndefined();
    unmount();

    const again = renderHook(() => useSpaceTree('space-not-served'), { wrapper });
    expect(again.result.current.notServed).toBe(true);
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(names(sent)).toEqual(['SpaceTree']);
  });

  test.each(['first', 'continuation'] as const)('the %s page error reaches the route boundary', async treeFailure => {
    const { sent, wrapper, continuedTree, recoverTree } = setup({ treeFailure });
    if (treeFailure === 'continuation') continuedTree();

    function Feed() {
      const { notServed } = useSpaceTree('space-real-error');
      return <output>{notServed ? 'Content unavailable' : 'Feed'}</output>;
    }

    const view = render(
      <MemoryRouter>
        <Error40XBoundary errorComponent={({ error }) => <output>{error?.message}</output>}>
          <Feed />
        </Error40XBoundary>
      </MemoryRouter>,
      { wrapper }
    );
    expect(await screen.findByText('Tree resolver failed')).toBeVisible();
    expect(screen.queryByText('Content unavailable')).not.toBeInTheDocument();
    expect(sent.map(operation => operation.variables.after)).toEqual(
      treeFailure === 'first' ? [undefined] : [undefined, 'cursor-p1']
    );
    if (treeFailure === 'continuation') {
      view.unmount();
      recoverTree();
      const { result } = renderHook(() => useSpaceTree('space-real-error'), { wrapper });
      await waitFor(() => expect(treePosts(result.current.tree).map(post => post.id)).toEqual(['p1', 'p2']));
      // The failed read left no part of the tree in the cache: the retry reads it whole again.
      expect(sent.map(operation => operation.variables.after)).toEqual([
        undefined,
        'cursor-p1',
        undefined,
        'cursor-p1',
      ]);
    }
  });
});

describe("useSpaceVirtualContributors (the widget's members read)", () => {
  test('the virtual contributors continue themselves', async () => {
    const { sent, wrapper } = setup();
    const { result } = renderHook(() => useSpaceVirtualContributors('space-vcs'), { wrapper });
    await waitFor(() => expect(result.current.members?.edges.map(edge => edge.node.actor.id)).toEqual(['vc1', 'vc2']));
    expect(result.current.notServed).toBe(false);
    expect(sent.map(operation => [operation.operationName, operation.variables.after])).toEqual([
      ['SpaceVirtualContributors', undefined],
      ['SpaceVirtualContributors', 'c-vc1'],
    ]);
  });

  test('a members read the server does not serve yet is notServed, asked once and never re-sent', async () => {
    const { sent, wrapper } = setup({ served: [] });
    const hook = () => useSpaceVirtualContributors('vcs-not-served');
    const { result, unmount } = renderHook(hook, { wrapper });
    await waitFor(() => expect(result.current.notServed).toBe(true));
    unmount();
    const again = renderHook(hook, { wrapper });
    expect(again.result.current.notServed).toBe(true);
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(names(sent)).toEqual(['SpaceVirtualContributors']);
  });
});
