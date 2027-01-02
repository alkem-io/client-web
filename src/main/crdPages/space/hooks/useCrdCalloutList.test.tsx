import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, test, vi } from 'vitest';
import {
  CalendarSpaceCanFragmentDoc,
  PostCardFragmentDoc,
  SpacePostResponsesDocument,
  StagePostPreviewFragmentDoc,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  PostCardFragment,
  SpacePostResponsesQuery,
  SpacePostResponsesQueryVariables,
  StagePostPreviewFragment,
} from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { useResponseCreatedSubscription } from '@/domain/collaboration/calloutContributions/post/useResponseCreatedSubscription';
import {
  SpaceStageNavigation,
  SpaceStageWidgets,
  usePostResponses,
  useSpaceNavigation,
  useSpaceStageRows,
  useSpaceVirtualContributors,
} from '@/domain/space/hooks/useSpacePage';
import useCalendarEvents from '@/domain/timeline/calendar/useCalendarEvents';
import { CalloutListConnector } from '../callout/CalloutListConnector';
import { nativePost, nativeResponseRow } from '../dataMappers/nativePostFixtures.test-utils';

const viewport = vi.hoisted(() => ({ visible: false, authenticated: true, subscriptions: true }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ isAuthenticated: viewport.authenticated }),
}));
vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => ({ isFeatureEnabled: (name: string) => name === 'SUBSCRIPTIONS' && viewport.subscriptions }),
}));
vi.mock('react-intersection-observer', () => ({ useInView: () => ({ ref: vi.fn(), inView: viewport.visible }) }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) => (options?.count === undefined ? key : `${key}:${options.count}`),
    i18n: { language: 'en' },
  }),
  Trans: ({ i18nKey }: { i18nKey: string }) => i18nKey,
}));
vi.mock('@/domain/space/context/useSpace', () => ({ useSpace: () => ({ space: { levelZeroSpaceId: 'space-1' } }) }));
vi.mock('@/domain/space/hooks/useSpacePermissionsAndEntitlements', () => ({
  default: () => ({ permissions: {}, entitlements: {}, loading: false }),
}));
vi.mock('./useCrdCalloutMoveActions', () => ({ useCrdCalloutMoveActions: () => undefined }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/crd/hooks/useGridColumnCount', () => ({ useGridColumnCount: () => [2, () => {}] }));
Object.defineProperty(Range.prototype, 'getClientRects', { configurable: true, value: () => [] });

const SPACE = 'space-1';
const stage = 'stage-a';
const NOT_SERVED = { errors: [{ message: 'Unknown field spacePosts', extensions: { code: 'VALIDATION' } }] };

const connection = <T,>(nodes: T[], hasNextPage = false) => ({
  __typename: 'PostConnection',
  edges: nodes.map((node, i) => ({ __typename: 'PostEdge', node, cursor: `cursor-${i}` })),
  pageInfo: { __typename: 'PageInfo', hasNextPage, endCursor: hasNextPage ? 'next' : null },
  totalCount: nodes.length,
});
const responseCursor = ({ sortOrder, id }: PostCardFragment) => JSON.stringify([sortOrder, id]);

const compareResponseKeys = (left: PostCardFragment, right: PostCardFragment) =>
  left.sortOrder - right.sortOrder || (left.id < right.id ? -1 : Number(left.id > right.id));

const manualResponsePage = (rows: PostCardFragment[], first: number, after?: string) => {
  const ordered = [...rows].sort(compareResponseKeys);
  const anchor = after ? ordered.findIndex(row => responseCursor(row) === after) : -1;
  if (after && anchor < 0) throw new Error(`Unknown manual response cursor ${after}`);
  const page = ordered.slice(anchor + 1, anchor + 1 + first);
  return {
    __typename: 'PostConnection',
    edges: page.map(node => ({ __typename: 'PostEdge', node, cursor: responseCursor(node) })),
    totalCount: rows.length,
    pageInfo: {
      __typename: 'PageInfo',
      endCursor: page.length ? responseCursor(page[page.length - 1]) : null,
      hasNextPage: anchor + page.length + 1 < rows.length,
    },
  };
};

const rows = (first: number, last: number, phaseMetadata: boolean) =>
  Array.from({ length: last - first }, (_, i) => {
    const id = `post-${first + i}`;
    const sortOrder = first + i;
    if (!phaseMetadata) return { __typename: 'Post', id, sortOrder };
    const post = nativePost(id, { sortOrder });
    return { ...post, status: post.postStatus };
  });

function setup({
  many = false,
  refused = false,
  withheldWidget = false,
  serverResponses,
  deferContinuation,
}: {
  many?: boolean;
  refused?: boolean;
  withheldWidget?: boolean;
  serverResponses?: PostCardFragment[];
  deferContinuation?: (deliver: () => void) => boolean;
} = {}) {
  const operations: Array<{ name: string; variables: Record<string, unknown> }> = [];
  const response = (id: string, sortOrder: number) => nativeResponseRow('post-0', id, { room: null, sortOrder });
  const previewRows = Array.from({ length: 6 }, (_, index) => response(`r${index}`, index));
  let pushResponse: ((response: ReturnType<typeof nativeResponseRow>) => void) | undefined;
  const previews = () => [
    {
      ...nativePost('post-0', { allowedResponseTypes: ['post', 'link'], responseCount: serverResponses?.length ?? 9 }),
      responses: serverResponses
        ? manualResponsePage(serverResponses, 6)
        : { ...connection(previewRows, true), totalCount: 9 },
    },
  ];
  const members = {
    __typename: 'MemberConnection',
    edges: [],
    pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: null },
  };
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          operations.push({ name: operation.operationName, variables: operation.variables });
          switch (operation.operationName) {
            case 'ResponseCreated':
              pushResponse = response =>
                observer.next({ data: { responseCreated: { ...response, entityType: 'post' } } });
              return;
            case 'SpaceStageFeed':
              observer.next(
                refused
                  ? NOT_SERVED
                  : withheldWidget && operation.variables.withVirtualContributors
                    ? { data: null, errors: [{ message: 'Roster refused', path: ['members'] }] }
                    : {
                        data: {
                          spacePosts: {
                            ...(operation.variables.after
                              ? connection(rows(100, 101, operation.variables.phaseMetadata))
                              : operation.variables.withCards
                                ? connection(previews())
                                : connection(rows(0, many ? 100 : 1, operation.variables.phaseMetadata), many)),
                            ...(operation.variables.withTags ? { tagCounts: [{ tag: 'shared', count: 2 }] } : {}),
                          },
                          ...(operation.variables.withCalendar ? { spaceEvents: connection([]) } : {}),
                          ...(operation.variables.withVirtualContributors ? { members } : {}),
                          ...(operation.variables.withNavigation
                            ? {
                                tree: {
                                  __typename: 'NodeConnection',
                                  edges: [],
                                  totalCount: 0,
                                  pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: null },
                                },
                              }
                            : {}),
                        },
                      }
              );
              break;
            case 'SpaceVirtualContributors':
              observer.next({ data: { members } });
              break;
            case 'PostDetail':
              observer.next({
                data: { post: nativePost(operation.variables.id, { responseKind: 'text', responseCount: 9 }) },
              });
              break;
            case 'SpacePostResponses': {
              const payload = {
                data: {
                  post: {
                    __typename: 'Post',
                    id: operation.variables.post,
                    responses: manualResponsePage(
                      serverResponses ?? previewRows,
                      operation.variables.first,
                      operation.variables.after
                    ),
                  },
                },
              };
              if (
                operation.variables.after &&
                deferContinuation?.(() => {
                  observer.next(payload);
                  observer.complete();
                })
              )
                return;
              observer.next(payload);
              break;
            }
            default:
              observer.error(new Error(`Unexpected operation ${operation.operationName}`));
          }
          observer.complete();
        })
    ),
  });
  client.cache.writeFragment({
    id: client.cache.identify({ __typename: 'Space', id: SPACE }),
    fragment: CalendarSpaceCanFragmentDoc,
    data: { __typename: 'Space', can: { __typename: 'SpaceCan', createEvent: false, update: false, delete: false } },
  });
  const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
  return {
    client,
    operations,
    wrapper,
    previewRows,
    push: (response: ReturnType<typeof nativeResponseRow>) => act(() => pushResponse?.(response)),
  };
}

describe('Space feed load boundaries', () => {
  test('requests the active tab’s lean list and follows its cursor without requesting bodies', async () => {
    const { operations, wrapper } = setup({ many: true });
    const { result } = renderHook(() => useSpaceStageRows(SPACE, stage), { wrapper });
    await waitFor(() => expect(result.current.posts).toHaveLength(101));
    expect(result.current.posts[100].id).toBe('post-100');
    expect(operations).toEqual([
      {
        name: 'SpaceStageFeed',
        variables: {
          space: SPACE,
          stage,
          first: 100,
          phaseMetadata: false,
          withCards: false,
          withTags: false,
          withNavigation: false,
          treeFirst: 500,
          withCalendar: false,
          withVirtualContributors: false,
          membersFirst: 500,
        },
      },
      {
        name: 'SpaceStageFeed',
        variables: {
          space: SPACE,
          stage,
          first: 100,
          phaseMetadata: false,
          withCards: false,
          after: 'next',
          withTags: false,
          withNavigation: false,
          treeFirst: 500,
          withCalendar: false,
          withVirtualContributors: false,
          membersFirst: 500,
        },
      },
    ]);
  });

  test('retains the active subspace phase’s list metadata', async () => {
    const { operations, wrapper } = setup();
    renderHook(() => useSpaceStageRows(SPACE, stage, true), { wrapper });
    await waitFor(() => expect(operations).toHaveLength(1));
    expect(operations[0]).toMatchObject({
      name: 'SpaceStageFeed',
      variables: { space: SPACE, stage, phaseMetadata: true },
    });
  });

  test('a refused feed is shown as unavailable without retrying when remounted', async () => {
    const { operations, wrapper } = setup({ refused: true });
    const { result, unmount } = renderHook(() => useSpaceStageRows(SPACE, stage), { wrapper });
    await waitFor(() => expect(result.current.notServed).toBe(true));
    unmount();
    const again = renderHook(() => useSpaceStageRows(SPACE, stage), { wrapper });
    expect(again.result.current).toMatchObject({ posts: [], loading: false, notServed: true });
    expect(operations).toHaveLength(1);
  });

  test('shares tags and the sidebar navigation with the first feed page', async () => {
    const { operations, wrapper } = setup({ many: true });
    function Navigation() {
      const { tree } = useSpaceNavigation(SPACE);
      return <output>Navigation {tree?.totalCount}</output>;
    }
    function Feed() {
      const feed = useSpaceStageRows(SPACE, stage, false, true, true);
      return (
        <SpaceStageNavigation value={feed.navigation}>
          <Navigation />
          <output>
            {feed.posts.length} posts, {feed.tags?.data?.[0]?.tag}
          </output>
        </SpaceStageNavigation>
      );
    }
    render(<Feed />, { wrapper });
    expect(await screen.findByText('101 posts, shared')).toBeInTheDocument();
    expect(screen.getByText('Navigation 0')).toBeInTheDocument();
    expect(operations).toMatchObject([
      { name: 'SpaceStageFeed', variables: { withTags: true, withNavigation: true } },
      { name: 'SpaceStageFeed', variables: { after: 'next', withTags: false, withNavigation: false } },
    ]);
  });

  test('takes the two configured widgets from the first stage request and leaves its continuation lean', async () => {
    const { operations, wrapper } = setup({ many: true });
    function Widgets() {
      const { members } = useSpaceVirtualContributors(SPACE);
      const { state } = useCalendarEvents({ spaceId: SPACE, parentSpaceId: undefined });
      return <output>{!state.loading && members ? 'widgets ready' : 'waiting'}</output>;
    }
    function Feed() {
      const feed = useSpaceStageRows(SPACE, stage, false, false, false, { calendar: true, virtualContributors: true });
      return (
        <SpaceStageWidgets value={feed.sidebar}>
          <Widgets />
          <output>{feed.posts.length} posts</output>
        </SpaceStageWidgets>
      );
    }
    render(<Feed />, { wrapper });
    await screen.findByText('101 posts');
    await screen.findByText('widgets ready');
    expect(operations).toMatchObject([
      { name: 'SpaceStageFeed', variables: { withCalendar: true, withVirtualContributors: true } },
      { name: 'SpaceStageFeed', variables: { after: 'next', withCalendar: false, withVirtualContributors: false } },
    ]);
  });

  test('an unsuccessful grouped roster leaves the feed and standalone roster usable', async () => {
    const { operations, wrapper } = setup({ withheldWidget: true });
    function Roster() {
      const { members } = useSpaceVirtualContributors(SPACE);
      return <output>{members ? 'roster ready' : 'waiting'}</output>;
    }
    function Feed() {
      const feed = useSpaceStageRows(SPACE, stage, false, false, false, { calendar: false, virtualContributors: true });
      return (
        <SpaceStageWidgets value={feed.sidebar}>
          <Roster />
          <output>{feed.posts.length} posts</output>
        </SpaceStageWidgets>
      );
    }
    render(<Feed />, { wrapper });
    await screen.findByText('1 posts');
    await screen.findByText('roster ready');
    expect(operations.map(({ name }) => name).sort()).toEqual([
      'SpaceStageFeed',
      'SpaceStageFeed',
      'SpaceVirtualContributors',
    ]);
  });

  test('refreshes the displayed stage and detail windows without rereading the feed or private submissions', async () => {
    viewport.visible = false;
    const post = 'post-0';
    const initial = Array.from({ length: 9 }, (_, sortOrder) =>
      nativeResponseRow(post, `r${sortOrder}`, { sortOrder })
    );
    const serverResponses = [...initial];
    const { client, operations, push, wrapper } = setup({ serverResponses });
    const Feed = () => {
      const feed = useSpaceStageRows(SPACE, stage, false, false, false, undefined, true);
      return <CalloutListConnector callouts={feed.posts} calloutsSetId={SPACE} />;
    };
    const { rerender } = render(<Feed />, { wrapper });
    await waitFor(() => expect(document.getElementById('post-0')).toBeInTheDocument());
    expect(operations.map(({ name }) => name)).toEqual(['SpaceStageFeed']);
    expect(screen.queryByText('Post post-0')).not.toBeInTheDocument();

    viewport.visible = true;
    rerender(<Feed />);
    expect(await screen.findByText('Post post-0')).toBeInTheDocument();
    await waitFor(() => expect(operations.map(({ name }) => name)).toEqual(['SpaceStageFeed', 'ResponseCreated']));
    expect(screen.getAllByText(/^Response r\d$/)).toHaveLength(3);

    const preview = () =>
      client.readFragment<StagePostPreviewFragment>({
        id: `Post:${post}`,
        fragment: StagePostPreviewFragmentDoc,
        fragmentName: 'StagePostPreview',
      });
    const window = (variables: SpacePostResponsesQueryVariables, rows: PostCardFragment[]) => {
      const query = SpacePostResponsesDocument;
      client.writeQuery({
        query,
        variables,
        data: { post: { __typename: 'Post', id: post, responses: manualResponsePage(rows, variables.first) } },
      });
      return () => client.readQuery<SpacePostResponsesQuery>({ query, variables })?.post?.responses;
    };
    const detail = window({ post, first: 100 }, initial);
    const mine = window({ post, first: 100, mine: true, order: 'NEWEST' }, []);
    const newest = window({ post, first: 100, order: 'NEWEST' }, initial);
    const privateAnswer = nativeResponseRow(post, 'answer', { contentKind: 'form_response', sortOrder: -4 });
    const submissions = window({ post, first: 100, channel: 'SUBMISSIONS' }, [privateAnswer]);
    const incoming = nativeResponseRow(post, 'new', { sortOrder: -1 });
    client.cache.writeFragment({ fragment: PostCardFragmentDoc, fragmentName: 'PostCard', data: incoming });
    serverResponses.push(incoming);
    push(incoming);
    push(incoming);
    push(initial[0]);
    push(nativeResponseRow(post, 'private', { contentKind: 'form_response', sortOrder: -3 }));
    expect(await screen.findByText('Response new')).toBeInTheDocument();
    const late = nativeResponseRow(post, 'late', { contentKind: 'link', sortOrder: 10 });
    serverResponses.push(late);
    push(late);
    push(late);

    const ids = (result: { edges: { node: { id: string } }[] } | null | undefined) =>
      result?.edges.map(({ node }) => node.id);
    expect(ids(preview()?.responses)).toEqual(['new', 'r0', 'r1', 'r2', 'r3', 'r4']);
    await waitFor(() =>
      expect(preview()).toMatchObject({
        responseCount: 11,
        responses: { totalCount: 11, pageInfo: { hasNextPage: true, endCursor: responseCursor(initial[4]) } },
      })
    );
    await waitFor(() => expect(ids(detail())).toEqual(['new', ...initial.map(({ id }) => id), 'late']));
    expect(detail()?.edges.every(({ cursor }) => cursor !== '')).toBe(true);
    expect(detail()?.totalCount).toBe(11);
    expect(ids(newest())).toEqual(initial.map(({ id }) => id));
    expect(ids(mine())).toEqual([]);
    expect(ids(submissions())).toEqual(['answer']);
    expect(submissions()?.totalCount).toBe(1);
    expect(operations.filter(({ name }) => name !== 'SpacePostResponses').map(({ name }) => name)).toEqual([
      'SpaceStageFeed',
      'ResponseCreated',
    ]);
    expect(
      operations.filter(({ name }) => name === 'SpacePostResponses').map(({ variables }) => variables)
    ).toMatchObject([
      { post, first: 6, channel: 'ORDINARY' },
      { post, first: 100, channel: 'ORDINARY' },
      { post, first: 6, channel: 'ORDINARY' },
      { post, first: 100, channel: 'ORDINARY' },
    ]);
  });

  test('keeps a filled response window at its requested capacity and continues from a retained cursor', async () => {
    const post = 'post-0';
    const initial = [0, 1, 2].map(sortOrder => nativeResponseRow(post, `r${sortOrder}`, { sortOrder }));
    const serverResponses = [...initial];
    const { client, operations, push, wrapper } = setup({ serverResponses });
    const query = SpacePostResponsesDocument;
    const read = (first: number) => {
      const variables = { post, first };
      client.writeQuery({
        query,
        variables,
        data: { post: { __typename: 'Post', id: post, responses: manualResponsePage(initial, initial.length) } },
      });
      return () => client.readQuery<SpacePostResponsesQuery>({ query, variables })?.post?.responses;
    };
    const filled = read(3);
    const { result } = renderHook(
      () => {
        useResponseCreatedSubscription(post, false, { first: 3 });
        return usePostResponses(SPACE, post, { limit: 3 });
      },
      { wrapper }
    );
    await waitFor(() => expect(operations.map(({ name }) => name)).toEqual(['ResponseCreated']));
    const tied = nativeResponseRow(post, 'tie-after-r1', { sortOrder: 1 });
    serverResponses.push(tied);
    push(tied);
    await waitFor(() =>
      expect(filled()).toMatchObject({
        edges: [{ node: { id: 'r0' } }, { node: { id: 'r1' } }, { node: { id: 'tie-after-r1' } }],
        totalCount: 4,
        pageInfo: { hasNextPage: true, endCursor: responseCursor(tied) },
      })
    );
    expect(operations.map(({ name }) => name)).toEqual(['ResponseCreated', 'SpacePostResponses']);

    const after = filled()?.pageInfo.endCursor;
    if (!after) throw new Error('Expected a continuation cursor');
    await act(() => result.current.fetchNextPage(after).then(() => undefined));
    const complete = filled();
    expect(complete?.edges.map(({ node }) => node.id)).toEqual(['r0', 'r1', 'tie-after-r1', 'r2']);
    expect(complete?.edges.map(({ cursor }) => cursor)).toEqual(
      [...serverResponses].sort(compareResponseKeys).map(responseCursor)
    );
    expect(complete?.pageInfo).toMatchObject({ hasNextPage: false, endCursor: responseCursor(initial[2]) });
    expect(operations.at(-1)).toMatchObject({ name: 'SpacePostResponses', variables: { after } });
  });

  test('continues an empty window after four pushed cards without repeating or skipping rows', async () => {
    const post = 'post-0';
    const first = 3;
    const serverResponses: PostCardFragment[] = [];
    const { client, operations, push, wrapper } = setup({ serverResponses });
    const variables = { post, first };
    client.writeQuery({
      query: SpacePostResponsesDocument,
      variables,
      data: { post: { __typename: 'Post', id: post, responses: manualResponsePage(serverResponses, first) } },
    });
    const { result } = renderHook(
      () => {
        useResponseCreatedSubscription(post, false, { first });
        return usePostResponses(SPACE, post, { limit: first });
      },
      { wrapper }
    );
    await waitFor(() => expect(operations.map(({ name }) => name)).toEqual(['ResponseCreated']));
    const read = () =>
      client.readQuery<SpacePostResponsesQuery>({ query: SpacePostResponsesDocument, variables })?.post?.responses;
    for (const sortOrder of [0, 1, 2, 3]) {
      const created = nativeResponseRow(post, `r${sortOrder}`, { sortOrder });
      serverResponses.push(created);
      push(created);
      if (serverResponses.length <= first) {
        expect(read()?.edges.every(({ cursor }) => cursor !== '')).toBe(true);
        await waitFor(() =>
          expect(read()?.edges.map(({ cursor }) => cursor)).toEqual(serverResponses.map(responseCursor))
        );
      }
    }
    await waitFor(() =>
      expect(read()).toMatchObject({
        edges: [{ node: { id: 'r0' } }, { node: { id: 'r1' } }, { node: { id: 'r2' } }],
        totalCount: 4,
        pageInfo: { hasNextPage: true, endCursor: responseCursor(serverResponses[2]) },
      })
    );
    expect(operations.map(({ name }) => name)).toEqual(['ResponseCreated', ...Array(4).fill('SpacePostResponses')]);
    const after = read()?.pageInfo.endCursor;
    if (!after) throw new Error('Expected a continuation cursor');
    await act(() => result.current.fetchNextPage(after).then(() => undefined));
    const complete = read();
    expect(complete?.edges.map(({ node }) => node.id)).toEqual(['r0', 'r1', 'r2', 'r3']);
    expect(complete?.edges.map(({ cursor }) => cursor)).toEqual(
      [...serverResponses].sort(compareResponseKeys).map(responseCursor)
    );
    expect(complete?.pageInfo).toMatchObject({ hasNextPage: false, endCursor: responseCursor(serverResponses[3]) });
    expect(operations.at(-1)).toMatchObject({ name: 'SpacePostResponses', variables: { after } });
  });

  test('a continuation with an older count still reaches an ordinary response added beyond its tail', async () => {
    const post = 'post-0';
    const first = 3;
    const serverResponses = [0, 1, 2, 3].map(sortOrder => nativeResponseRow(post, `r${sortOrder}`, { sortOrder }));
    let release: (() => void) | undefined;
    const { client, operations, push, wrapper } = setup({
      serverResponses,
      deferContinuation: deliver => {
        if (release) return false;
        release = deliver;
        return true;
      },
    });
    const query = SpacePostResponsesDocument;
    const variables = { post, first };
    const read = () => client.readQuery<SpacePostResponsesQuery>({ query, variables })?.post?.responses;
    client.writeQuery({
      query,
      variables,
      data: { post: { __typename: 'Post', id: post, responses: manualResponsePage(serverResponses, first) } },
    });
    const { result } = renderHook(
      () => {
        useResponseCreatedSubscription(post, false, { first });
        return usePostResponses(SPACE, post, { limit: first });
      },
      { wrapper }
    );
    await waitFor(() => expect(operations.map(({ name }) => name)).toEqual(['ResponseCreated']));
    const after = read()?.pageInfo.endCursor;
    if (!after) throw new Error('Expected the first continuation cursor');
    let continuation: Promise<unknown> | undefined;
    act(() => {
      continuation = result.current.fetchNextPage(after);
    });
    await waitFor(() => expect(release).toBeDefined());

    const incoming = nativeResponseRow(post, 'r4', { sortOrder: 4 });
    serverResponses.push(incoming);
    push(incoming);
    await waitFor(() => expect(read()?.totalCount).toBe(5));
    await act(async () => {
      release?.();
      await continuation;
    });
    const next = read()?.pageInfo.endCursor;
    expect(next).toBe(responseCursor(serverResponses[3]));
    expect(read()).toMatchObject({ totalCount: 5, pageInfo: { hasNextPage: true } });
    if (!next) throw new Error('Expected the updated continuation cursor');
    await act(() => result.current.fetchNextPage(next).then(() => undefined));
    expect(read()?.edges.map(edge => edge.node.id)).toEqual(['r0', 'r1', 'r2', 'r3', 'r4']);
    expect(read()?.pageInfo.hasNextPage).toBe(false);
  });

  test('opens the live socket only for a signed-in viewer with subscriptions enabled', async () => {
    const { operations, wrapper } = setup();
    viewport.authenticated = false;
    try {
      const { rerender } = renderHook(() => useResponseCreatedSubscription('post-0', false), { wrapper });
      expect(operations).toEqual([]);
      viewport.authenticated = true;
      viewport.subscriptions = false;
      rerender();
      expect(operations).toEqual([]);
      viewport.subscriptions = true;
      rerender();
      await waitFor(() => expect(operations.map(({ name }) => name)).toEqual(['ResponseCreated']));
    } finally {
      viewport.authenticated = true;
      viewport.subscriptions = true;
    }
  });

  test('updates the cached ordinary board cards and leaves the form framing intact', async () => {
    const { client, operations, push, wrapper } = setup();
    const id = 'board';
    const post = nativePost(id, {
      contentKind: 'task_board',
      responseCount: 1,
      content: {
        __typename: 'TaskBoardContent',
        framingKind: 'form',
        framing: { __typename: 'FormContent', questions: [], responseCount: 1, myResponseCount: 0 },
        columns: [],
        tasks: [nativeResponseRow(id, 'task-1', { contentKind: 'task' })],
      },
    });
    const fragment = { fragment: PostCardFragmentDoc, fragmentName: 'PostCard' };
    client.writeFragment({ ...fragment, data: post });
    renderHook(() => useResponseCreatedSubscription(id, false), { wrapper });
    await waitFor(() => expect(operations.map(({ name }) => name)).toEqual(['ResponseCreated']));
    const created = nativeResponseRow(id, 'task-2', { contentKind: 'task', sortOrder: -1 });
    push(created);
    push(created);
    push(nativeResponseRow(id, 'answer', { contentKind: 'form_response', sortOrder: -2 }));
    expect(client.readFragment<PostCardFragment>({ ...fragment, id: `Post:${id}` })).toMatchObject({
      responseCount: 2,
      content: { framing: { responseCount: 1 }, tasks: [{ id: 'task-1' }, { id: 'task-2' }] },
    });
    expect(operations.map(({ name }) => name)).toEqual(['ResponseCreated']);
  });
});
