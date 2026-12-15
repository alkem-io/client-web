import { ApolloClient, ApolloLink, ApolloProvider, Observable, type Operation } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { NativeConfigurationDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { foundationTestData } from '@/core/foundation/foundationTestData';
import type { ActivityItemData } from '@/crd/components/dashboard/ActivityFeed';
import { CrdSpaceActivityDialogConnector } from './CrdSpaceActivityDialogConnector';

const subscription = vi.hoisted(() => ({ live: false }));
// The subscription is gated on the platform flag and a signed-in user; with `live` the test opens it directly, and the
// real update (the pushed activity goes on top of the feed) runs.
vi.mock('@/core/apollo/subscriptions/useSubscribeToMore', async () => {
  const { useEffect } = await import('react');
  return {
    default: (
      subscribeToMore: (options: unknown) => () => void,
      { skip, ...options }: { skip?: boolean; variables?: unknown }
    ) => {
      const enabled = subscription.live && !skip;
      useEffect(() => (enabled ? subscribeToMore(options) : undefined), [enabled]);
      return { enabled };
    },
  };
});
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/crd/components/dashboard/ActivityDialog', () => ({
  ActivityDialog: ({ open, children }: { open: boolean; children: ReactNode }) => (open ? children : null),
}));
vi.mock('@/crd/components/dashboard/ActivityFeed', () => ({
  ActivityFeed: ({
    items,
    hasMore,
    onLoadMore,
  }: {
    items: ActivityItemData[];
    hasMore?: boolean;
    onLoadMore?: () => void;
  }) => (
    <>
      <output aria-label="feed">{items.length}</output>
      <ul aria-label="rows">
        {items.map(item => (
          <li key={item.id}>{item.titlePlain}</li>
        ))}
      </ul>
      {hasMore && (
        <button type="button" onClick={onLoadMore}>
          Load next
        </button>
      )}
    </>
  ),
}));

function setup() {
  const sent: Operation[] = [];
  const cache = createV2Cache();
  cache.writeQuery({
    query: NativeConfigurationDocument,
    data: {
      config: {
        ...foundationTestData().config,
        activityKinds: [
          { __typename: 'ActivityKindInfo', type: 'callout-published' },
          { __typename: 'ActivityKindInfo', type: 'whiteboard-content-modified' },
        ],
      },
    },
  });
  const client = new ApolloClient({
    cache,
    link: new ApolloLink(operation => {
      sent.push(operation);
      const continuation = Boolean(operation.variables.after);
      return new Observable(observer => {
        observer.next({
          data: {
            spaceActivity: {
              __typename: 'ActivityConnection',
              edges: continuation
                ? [
                    {
                      __typename: 'ActivityEdge',
                      cursor: 'later',
                      node: {
                        __typename: 'Activity',
                        id: 'event',
                        type: 'callout-published',
                        createdAt: '2026-11-27T12:00:00Z',
                        messageText: null,
                        actor: null,
                        space: null,
                        subject: null,
                        parentPost: null,
                      },
                    },
                  ]
                : [],
              pageInfo: {
                __typename: 'PageInfo',
                hasNextPage: !continuation,
                endCursor: continuation ? 'later' : 'opaque',
              },
            },
          },
        });
        observer.complete();
      });
    }),
  });
  const view = (open: boolean) => (
    <ApolloProvider client={client}>
      <CrdSpaceActivityDialogConnector open={open} onOpenChange={vi.fn()} spaceId="space" />
    </ApolloProvider>
  );
  const { rerender } = render(view(false));
  return { sent, setOpen: (open: boolean) => rerender(view(open)) };
}

describe('CrdSpaceActivityDialogConnector (021 T016, D7)', () => {
  test('reads the model activity on open, filters configured types, and follows a masked page', async () => {
    const { sent, setOpen } = setup();
    expect(sent).toEqual([]);
    setOpen(true);

    const more = await screen.findByRole('button', { name: 'Load next' });
    expect(sent.map(operation => [operation.operationName, operation.variables])).toEqual([
      ['SpaceRecentActivity', { space: 'space', types: ['callout-published'] }],
    ]);
    expect(screen.getByLabelText('feed')).toHaveTextContent('0');

    fireEvent.click(more);

    await waitFor(() => expect(screen.getByLabelText('feed')).toHaveTextContent('1'));
    expect(sent[1]?.variables).toEqual({ space: 'space', types: ['callout-published'], after: 'opaque' });
    expect(screen.queryByRole('button', { name: 'Load next' })).toBeNull();
  });
});

const activityNode = (id: string, type: string, messageText: string | null, subject: Record<string, unknown>) => ({
  __typename: 'Activity',
  id,
  type,
  createdAt: '2026-12-01T12:00:00Z',
  messageText,
  actor: null,
  space: { __typename: 'Space', id: 'space', url: '/space', about: { __typename: 'About', displayName: 'Space' } },
  subject,
  parentPost: null,
});

const commentedPost = {
  __typename: 'Post',
  id: 'post',
  entityType: 'post',
  url: '/space/post',
  about: { __typename: 'About', displayName: 'Response' },
  parentPost: null,
};

test('displays comment text from the page and live entries, and falls back when a new page returns null', async () => {
  let pushLive: ((data: Record<string, unknown>) => void) | undefined;
  let pageReads = 0;
  let text: string | null = 'Great **idea**';
  const cache = createV2Cache();
  cache.writeQuery({
    query: NativeConfigurationDocument,
    data: {
      config: {
        ...foundationTestData().config,
        activityKinds: ['post-comment', 'update-sent'].map(type => ({ __typename: 'ActivityKindInfo', type })),
      },
    },
  });
  const updatesRoom = { __typename: 'Room', id: 'updates', entityType: 'room' };
  const client = new ApolloClient({
    cache,
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          if (operation.operationName === 'ActivityCreated') {
            pushLive = data => observer.next({ data });
            return;
          }
          expect(operation.operationName).toBe('SpaceRecentActivity');
          pageReads++;
          observer.next({
            data: {
              spaceActivity: {
                __typename: 'ActivityConnection',
                edges: [
                  { cursor: 'a', node: activityNode('comment', 'post-comment', text, commentedPost) },
                  { cursor: 'b', node: activityNode('update', 'update-sent', null, updatesRoom) },
                ].map(edge => ({ __typename: 'ActivityEdge', ...edge })),
                pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: 'b' },
              },
            },
          });
          observer.complete();
        })
    ),
  });
  subscription.live = true;
  onTestFinished(() => {
    subscription.live = false;
    client.stop();
  });
  const dialog = (open: boolean) => (
    <ApolloProvider client={client}>
      <CrdSpaceActivityDialogConnector open={open} onOpenChange={vi.fn()} spaceId="space" />
    </ApolloProvider>
  );
  const { rerender } = render(dialog(true));
  const rows = () => screen.queryAllByRole('listitem').map(row => row.textContent);
  await waitFor(() => expect(rows()).toEqual(['Great idea', 'activity.iconLabel.UPDATE_SENT']));
  await waitFor(() => expect(pushLive).toBeDefined());
  act(() => pushLive?.({ activityCreated: activityNode('live', 'post-comment', 'Live comment', commentedPost) }));
  await waitFor(() => expect(rows()).toEqual(['Live comment', 'Great idea', 'activity.iconLabel.UPDATE_SENT']));
  expect(pageReads).toBe(1);

  rerender(dialog(false));
  text = null;
  rerender(dialog(true));
  await waitFor(() =>
    expect(rows()).toEqual(['activity.iconLabel.CALLOUT_POST_COMMENT', 'activity.iconLabel.UPDATE_SENT'])
  );
  expect(pageReads).toBe(2);
});
