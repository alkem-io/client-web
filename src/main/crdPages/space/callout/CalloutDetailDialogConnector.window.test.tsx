import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { PostCardFragmentDoc } from '@/core/apollo/generated-v2/apollo-hooks';
import type { PostCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { mapPostToCallout } from '../dataMappers/calloutDataMapper';
import { nativePost, nativeResponse, nativeResponseRow } from '../dataMappers/nativePostFixtures.test-utils';
import { CalloutDetailDialogConnector } from './CalloutDetailDialogConnector';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) => (options?.count === undefined ? key : `${key}:${options.count}`),
    i18n: { language: 'en' },
  }),
  Trans: ({ i18nKey }: { i18nKey: string }) => i18nKey,
}));
// Write controls owned by another task, with legacy reads of their own: not part of the dialog's read path here.
vi.mock('./CalloutSettingsConnector', () => ({ CalloutSettingsConnector: () => null }));
vi.mock('./CalloutShareDialog', () => ({ CalloutShareDialog: () => null }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

const NOT_SERVED = {
  errors: [
    { message: 'Unknown argument "stopAt"', extensions: { code: 'VALIDATION' }, locations: [{ line: 1, column: 1 }] },
  ],
};
const responseRows = (parent: string, count: number) =>
  Array.from({ length: count }, (_, i) => nativeResponseRow(parent, `r${i}`, { room: null, sortOrder: count - i }));

/**
 * The feed's card already holds the post (D2 PostCard); the page's space tree holds its response rows (depth 2), or
 * the server does not serve the tree read yet (`responses` undefined).
 */
function setup(post: PostCardFragment, responses?: PostCardFragment[], space = 'space-1') {
  const operations: string[] = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          operations.push(operation.operationName);
          if (operation.operationName === 'SpacePostResponses' && !responses) observer.next(NOT_SERVED);
          else if (operation.operationName === 'SpacePostResponses' && responses) {
            observer.next({
              data: {
                post: {
                  __typename: 'Post',
                  id: post.id,
                  responses: {
                    __typename: 'PostConnection',
                    totalCount: responses.length,
                    pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: null },
                    edges: [...responses]
                      .sort((a, b) => a.sortOrder - b.sortOrder)
                      .map(node => ({ __typename: 'PostEdge', cursor: node.id, node })),
                  },
                },
              },
            });
          } else observer.error(new Error(`unexpected ${operation.operationName}`));
          observer.complete();
        })
    ),
  });
  client.writeFragment({ fragment: PostCardFragmentDoc, fragmentName: 'PostCard', id: `Post:${post.id}`, data: post });
  const view = (open: boolean) => (
    <ApolloProvider client={client}>
      <CalloutDetailDialogConnector open={open} onOpenChange={vi.fn()} callout={mapPostToCallout(post, [], space)} />
    </ApolloProvider>
  );
  return { operations, view };
}

describe('CalloutDetailDialogConnector response window (021 FR-009, D4)', () => {
  test('opening loads the selected post’s responses once, in order', async () => {
    const post = nativePost('p1', { responseKind: 'text', responseCount: 5 });
    const { operations, view } = setup(post, responseRows('p1', 5));
    const { rerender } = render(view(false));
    expect(operations).toEqual([]);

    rerender(view(true));
    await waitFor(() => expect(screen.getAllByText(/^Response r\d+$/)).toHaveLength(5));
    expect(screen.getAllByText(/^Response r\d+$/).map(item => item.textContent)).toEqual(
      ['r4', 'r3', 'r2', 'r1', 'r0'].map(id => `Response ${id}`)
    );

    rerender(view(false));
    rerender(view(true));
    await waitFor(() => expect(screen.getAllByText(/^Response r\d+$/)).toHaveLength(5));
    expect(operations).toEqual(['SpacePostResponses']);
  });

  test("a task board's dialog sends nothing: its tasks are the board's typed content", async () => {
    const board = nativePost('board', {
      contentKind: 'task_board',
      responseKind: 'task',
      responseCount: 2,
      content: {
        __typename: 'TaskBoardContent',
        framingKind: 'text',
        framing: null,
        columns: [{ __typename: 'Stage', id: 'todo', name: 'To do', sortOrder: 0 }],
        tasks: [0, 1].map(i => nativeResponse(`r${i}`, { contentKind: 'task', room: null, sortOrder: i })),
      },
    });
    const { operations, view } = setup(board, []);
    render(view(true));
    await waitFor(() => expect(screen.getAllByText(/^Response r\d+$/)).toHaveLength(2));
    expect(operations).toEqual([]);
  });

  test('a refused response read says so once and is not retried', async () => {
    const post = nativePost('p1', { responseKind: 'text', responseCount: 5 });
    const { operations, view } = setup(post, undefined, 'space-window-not-served');
    const { rerender } = render(view(true));
    await waitFor(() => expect(screen.getAllByText('tabs.unavailable')).toHaveLength(1));
    expect(screen.queryByText(/^Response r\d+$/)).not.toBeInTheDocument();

    rerender(view(false));
    rerender(view(true));
    await waitFor(() => expect(screen.getAllByText('tabs.unavailable')).toHaveLength(1));
    expect(operations).toEqual(['SpacePostResponses']);
  });
});
