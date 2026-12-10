import { ApolloClient, ApolloLink, ApolloProvider, Observable, type Operation } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { NativeConfigurationDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { foundationTestData } from '@/core/foundation/foundationTestData';
import type { ActivityItemData } from '@/crd/components/dashboard/ActivityFeed';
import { CrdSpaceActivityDialogConnector } from './CrdSpaceActivityDialogConnector';

const matrix = vi.hoisted(() => ({ client: null as unknown, live: false }));
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => matrix.client }));
// The subscription is gated on the platform flag and a signed-in user; with `live` the test opens it directly, and the
// real update (the pushed activity goes on top of the feed) runs.
vi.mock('@/core/apollo/subscriptions/useSubscribeToMore', async () => {
  const { useEffect } = await import('react');
  return {
    default: (
      subscribeToMore: (options: unknown) => () => void,
      { skip, ...options }: { skip?: boolean; variables?: unknown }
    ) => {
      const enabled = matrix.live && !skip;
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
                        payload: {},
                        actor: null,
                        space: null,
                        subject: null,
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

const HS = 'hs.test';
const POST_ROOM = '019435a6-8be3-7d28-a5f2-b05f03f76401';
const UPDATES_ROOM = '019435a6-8be3-7d28-a5f2-b05f03f76402';
const COMMENT = '019435a6-8be3-7d28-a5f2-b05f03f76411';
const UPDATE = '019435a6-8be3-7d28-a5f2-b05f03f76412';
const LIVE_COMMENT = '019435a6-8be3-7d28-a5f2-b05f03f76413';

const activityNode = (id: string, type: string, messageId: string, subject: Record<string, unknown>) => ({
  __typename: 'Activity',
  id,
  type,
  createdAt: '2026-12-01T12:00:00Z',
  payload: { message_id: messageId },
  actor: null,
  space: { __typename: 'Space', id: 'space', url: '/space', about: { __typename: 'About', displayName: 'Space' } },
  subject,
});

const commentedPost = {
  __typename: 'Post',
  id: 'post',
  entityType: 'post',
  url: '/space/post',
  about: { __typename: 'About', displayName: 'Response' },
  parentPost: null,
  room: { __typename: 'Room', id: POST_ROOM },
};

const roomEvent = (roomId: string, messageId: string, content: Record<string, unknown>) => ({
  event_id: `$${messageId}`,
  room_id: `!${roomId}:${HS}`,
  type: 'm.room.message',
  sender: `@author:${HS}`,
  origin_server_ts: 1,
  content,
});

const liveCommentEvent = () => {
  const original = roomEvent(POST_ROOM, LIVE_COMMENT, { msgtype: 'm.text', body: 'frist' });
  return {
    ...original,
    unsigned: {
      'm.relations': {
        'm.replace': {
          ...original,
          event_id: '$edit',
          origin_server_ts: 2,
          content: {
            'm.new_content': { msgtype: 'm.text', body: 'first, edited' },
            'm.relates_to': { rel_type: 'm.replace', event_id: `$${LIVE_COMMENT}` },
          },
        },
      },
    },
  };
};

describe('CrdSpaceActivityDialogConnector — comment and update text', () => {
  test('a comment shows its Matrix text, also when pushed live and edited; an unreadable update keeps its label', async () => {
    let pushLive: ((data: Record<string, unknown>) => void) | undefined;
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
    const updatesRoom = { __typename: 'Room', id: UPDATES_ROOM, entityType: 'room' };
    const client = new ApolloClient({
      cache,
      link: new ApolloLink(
        operation =>
          new Observable(observer => {
            if (operation.operationName === 'ActivityCreated') {
              pushLive = data => observer.next({ data });
              return;
            }
            observer.next({
              data: {
                spaceActivity: {
                  __typename: 'ActivityConnection',
                  edges: [
                    { cursor: 'a', node: activityNode('comment', 'post-comment', COMMENT, commentedPost) },
                    { cursor: 'b', node: activityNode('update', 'update-sent', UPDATE, updatesRoom) },
                  ].map(edge => ({ __typename: 'ActivityEdge', ...edge })),
                  pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: 'b' },
                },
              },
            });
            observer.complete();
          })
      ),
    });
    // The single-event read answers after a delay: the comments with their text, the update with a refusal.
    const authedRequest = vi.fn(
      (_method: string, path: string) =>
        new Promise((resolve, reject) =>
          setTimeout(() => {
            if (path.endsWith(encodeURIComponent(`$${COMMENT}`))) {
              resolve({ event: roomEvent(POST_ROOM, COMMENT, { msgtype: 'm.text', body: 'Great **idea**' }) });
            } else if (path.endsWith(encodeURIComponent(`$${LIVE_COMMENT}`))) {
              resolve({ event: liveCommentEvent() });
            } else {
              reject(new Error('M_FORBIDDEN'));
            }
          }, 5)
        )
    );
    matrix.client = { getUserId: () => `@me:${HS}`, http: { authedRequest } };
    matrix.live = true;
    onTestFinished(() => {
      matrix.client = null;
      matrix.live = false;
    });

    render(
      <ApolloProvider client={client}>
        <CrdSpaceActivityDialogConnector open={true} onOpenChange={vi.fn()} spaceId="space" />
      </ApolloProvider>
    );

    const rows = () => screen.queryAllByRole('listitem').map(row => row.textContent);
    await waitFor(() => expect(rows()).toEqual(['Great idea', 'activity.iconLabel.UPDATE_SENT']));
    expect(authedRequest).toHaveBeenCalledWith(
      'GET',
      `/rooms/${encodeURIComponent(`!${POST_ROOM}:${HS}`)}/context/${encodeURIComponent(`$${COMMENT}`)}`,
      { limit: '0' },
      undefined,
      expect.anything()
    );

    await waitFor(() => expect(pushLive).toBeDefined());
    act(() => pushLive?.({ activityCreated: activityNode('live', 'post-comment', LIVE_COMMENT, commentedPost) }));
    await waitFor(() => expect(rows()).toEqual(['first, edited', 'Great idea', 'activity.iconLabel.UPDATE_SENT']));
    // One read per message: the live entry adds exactly one; the entries already read are not read again.
    expect(authedRequest).toHaveBeenCalledTimes(3);
  });

  test('a comment deleted since the feed last showed it shows its label when the feed opens again', async () => {
    const cache = createV2Cache();
    cache.writeQuery({
      query: NativeConfigurationDocument,
      data: {
        config: {
          ...foundationTestData().config,
          activityKinds: [{ __typename: 'ActivityKindInfo', type: 'post-comment' }],
        },
      },
    });
    const client = new ApolloClient({
      cache,
      link: new ApolloLink(
        () =>
          new Observable(observer => {
            observer.next({
              data: {
                spaceActivity: {
                  __typename: 'ActivityConnection',
                  edges: [
                    {
                      __typename: 'ActivityEdge',
                      cursor: 'a',
                      node: activityNode('comment', 'post-comment', COMMENT, commentedPost),
                    },
                  ],
                  pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: 'a' },
                },
              },
            });
            observer.complete();
          })
      ),
    });
    let redacted = false;
    const authedRequest = vi.fn(async () => ({
      event: {
        ...roomEvent(POST_ROOM, COMMENT, redacted ? {} : { msgtype: 'm.text', body: 'Soon deleted' }),
        ...(redacted && { unsigned: { redacted_because: { type: 'm.room.redaction' } } }),
      },
    }));
    matrix.client = { getUserId: () => `@me:${HS}`, http: { authedRequest } };
    onTestFinished(() => {
      matrix.client = null;
    });
    const dialog = () => (
      <ApolloProvider client={client}>
        <CrdSpaceActivityDialogConnector open={true} onOpenChange={vi.fn()} spaceId="space" />
      </ApolloProvider>
    );
    const rows = () => screen.queryAllByRole('listitem').map(row => row.textContent);

    const first = render(dialog());
    await waitFor(() => expect(rows()).toEqual(['Soon deleted']));
    first.unmount();

    redacted = true;
    render(dialog());
    await waitFor(() => expect(rows()).toEqual(['activity.iconLabel.CALLOUT_POST_COMMENT']));
    expect(authedRequest).toHaveBeenCalledTimes(2);
  });

  test('a dialog that stays mounted reads the text again each time it opens', async () => {
    const cache = createV2Cache();
    cache.writeQuery({
      query: NativeConfigurationDocument,
      data: {
        config: {
          ...foundationTestData().config,
          activityKinds: [{ __typename: 'ActivityKindInfo', type: 'post-comment' }],
        },
      },
    });
    const client = new ApolloClient({
      cache,
      link: new ApolloLink(
        () =>
          new Observable(observer => {
            observer.next({
              data: {
                spaceActivity: {
                  __typename: 'ActivityConnection',
                  edges: [
                    {
                      __typename: 'ActivityEdge',
                      cursor: 'a',
                      node: activityNode('comment', 'post-comment', COMMENT, commentedPost),
                    },
                  ],
                  pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: 'a' },
                },
              },
            });
            observer.complete();
          })
      ),
    });
    let redacted = false;
    const authedRequest = vi.fn(async () => ({
      event: {
        ...roomEvent(POST_ROOM, COMMENT, redacted ? {} : { msgtype: 'm.text', body: 'Soon deleted' }),
        ...(redacted && { unsigned: { redacted_because: { type: 'm.room.redaction' } } }),
      },
    }));
    matrix.client = { getUserId: () => `@me:${HS}`, http: { authedRequest } };
    onTestFinished(() => {
      matrix.client = null;
    });
    const dialog = (open: boolean) => (
      <ApolloProvider client={client}>
        <CrdSpaceActivityDialogConnector open={open} onOpenChange={vi.fn()} spaceId="space" />
      </ApolloProvider>
    );
    const rows = () => screen.queryAllByRole('listitem').map(row => row.textContent);

    const { rerender } = render(dialog(true));
    await waitFor(() => expect(rows()).toEqual(['Soon deleted']));
    rerender(dialog(false));

    redacted = true;
    rerender(dialog(true));
    await waitFor(() => expect(rows()).toEqual(['activity.iconLabel.CALLOUT_POST_COMMENT']));
    expect(authedRequest).toHaveBeenCalledTimes(2);
  });
});
