import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { CalloutListConnector } from '../callout/CalloutListConnector';
import { nativePost, nativeResponseRow } from '../dataMappers/nativePostFixtures.test-utils';
import { useSpaceFeed } from './useCrdCalloutList';

const viewport = vi.hoisted(() => ({ visible: false }));
vi.mock('react-intersection-observer', () => ({ useInView: () => ({ ref: vi.fn(), inView: viewport.visible }) }));
vi.mock('@/domain/collaboration/calloutContributions/post/useCalloutPostCreatedSubscription', () => ({
  useResponseCreatedSubscription: () => undefined,
}));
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
const rows = (first: number, last: number) =>
  Array.from({ length: last - first }, (_, i) => ({
    __typename: 'Post',
    id: `post-${first + i}`,
    sortOrder: first + i,
  }));

function setup({ many = false, refused = false } = {}) {
  const operations: Array<{ name: string; variables: Record<string, unknown> }> = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          operations.push({ name: operation.operationName, variables: operation.variables });
          switch (operation.operationName) {
            case 'SpaceStageFeed':
              observer.next(
                refused
                  ? NOT_SERVED
                  : {
                      data: {
                        spacePosts: operation.variables.after
                          ? connection(rows(100, 101))
                          : connection(rows(0, many ? 100 : 1), many),
                      },
                    }
              );
              break;
            case 'PostDetail':
              observer.next({
                data: { post: nativePost(operation.variables.id, { responseKind: 'text', responseCount: 9 }) },
              });
              break;
            case 'SpacePostResponses':
              observer.next({
                data: {
                  post: {
                    __typename: 'Post',
                    id: operation.variables.post,
                    responses: connection(
                      Array.from({ length: 6 }, (_, index) =>
                        nativeResponseRow('post-0', `r${index}`, { room: null, sortOrder: index })
                      )
                    ),
                  },
                },
              });
              break;
            default:
              observer.error(new Error(`Unexpected operation ${operation.operationName}`));
          }
          observer.complete();
        })
    ),
  });
  const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
  return { operations, wrapper };
}

describe('Space feed load boundaries', () => {
  test('requests the active tab’s lean list and follows its cursor without requesting bodies', async () => {
    const { operations, wrapper } = setup({ many: true });
    const { result } = renderHook(() => useSpaceFeed(SPACE, stage), { wrapper });
    await waitFor(() => expect(result.current.posts).toHaveLength(101));
    expect(result.current.posts[100].id).toBe('post-100');
    expect(operations).toEqual([
      { name: 'SpaceStageFeed', variables: { space: SPACE, stage, first: 100, phaseMetadata: false } },
      { name: 'SpaceStageFeed', variables: { space: SPACE, stage, first: 100, phaseMetadata: false, after: 'next' } },
    ]);
  });

  test('retains the active subspace phase’s list metadata', async () => {
    const { operations, wrapper } = setup();
    renderHook(() => useSpaceFeed(SPACE, stage, true), { wrapper });
    await waitFor(() => expect(operations).toHaveLength(1));
    expect(operations[0]).toMatchObject({
      name: 'SpaceStageFeed',
      variables: { space: SPACE, stage, phaseMetadata: true },
    });
  });

  test('a refused feed is shown as unavailable without retrying when remounted', async () => {
    const { operations, wrapper } = setup({ refused: true });
    const { result, unmount } = renderHook(() => useSpaceFeed(SPACE, stage), { wrapper });
    await waitFor(() => expect(result.current.notServed).toBe(true));
    unmount();
    const again = renderHook(() => useSpaceFeed(SPACE, stage), { wrapper });
    expect(again.result.current).toMatchObject({ posts: [], loading: false, notServed: true });
    expect(operations).toHaveLength(1);
  });

  test('the body and six-response preview load on the first viewport intersection', async () => {
    viewport.visible = false;
    const { operations, wrapper } = setup();
    const Feed = () => {
      const feed = useSpaceFeed(SPACE, stage);
      return <CalloutListConnector callouts={feed.posts} calloutsSetId={SPACE} />;
    };
    const { rerender } = render(<Feed />, { wrapper });
    await waitFor(() => expect(document.getElementById('post-0')).toBeInTheDocument());
    expect(operations.map(({ name }) => name)).toEqual(['SpaceStageFeed']);
    expect(screen.queryByText('Post post-0')).not.toBeInTheDocument();

    viewport.visible = true;
    rerender(<Feed />);
    expect(await screen.findByText('Post post-0')).toBeInTheDocument();
    await waitFor(() => expect(operations).toHaveLength(3));
    expect(operations.slice(1)).toEqual([
      { name: 'PostDetail', variables: { id: 'post-0' } },
      { name: 'SpacePostResponses', variables: { post: 'post-0', first: 6, mine: false, order: 'MANUAL' } },
    ]);
    expect(screen.getAllByText(/^Response r\d$/)).toHaveLength(3);
  });
});
