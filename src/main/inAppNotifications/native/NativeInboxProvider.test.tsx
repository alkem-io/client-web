import { ApolloClient, ApolloLink, ApolloProvider, InMemoryCache, Observable } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createClient } from 'matrix-js-sdk';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { NotificationCategory, NotificationState } from '@/core/apollo/generated-v2/graphql-schema';
import { NativeInboxProvider, useNativeInbox } from './NativeInboxProvider';
import { chatSearch, noticeContent, notificationItem } from './notificationItem';

const state = vi.hoisted(() => ({
  actorId: '7bd8d84a-6019-4be2-bc27-290847b93f89',
  client: undefined as ReturnType<typeof import('matrix-js-sdk').createClient> | undefined,
  refresh: undefined as (() => void) | undefined,
}));

vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({
    data: { viewer: { actor: { id: state.actorId }, session: { authenticated: true } } },
  }),
}));
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => state.client }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

function Bell() {
  const inbox = useNativeInbox();
  // The unread-count push (InAppNotificationCountSubscriber) calls the inbox's refresh.
  useEffect(() => {
    state.refresh = inbox?.refresh;
  });
  return (
    <button type="button" onClick={inbox?.open}>
      Unread {inbox?.unread}
    </button>
  );
}

it('refreshes the closed inbox on each pushed unread count and keeps the open list as it is read', async () => {
  const matrix = createClient({ baseUrl: 'https://matrix.test' });
  state.client = matrix;
  let unread = 1;
  let mention = true;
  const calls: boolean[] = [];
  const apollo = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          expect(operation.operationName).toBe('V2Inbox');
          const showInbox = !!operation.variables.showInbox;
          calls.push(showInbox);
          observer.next({
            data: {
              viewer: { id: state.actorId, unread: { notifications: unread, byCategory: [] } },
              ...(showInbox
                ? {
                    notifications: {
                      edges: mention
                        ? [
                            {
                              cursor: 'first',
                              node: {
                                id: '9fd527da-8591-458f-8463-d843709fc089',
                                category: 'MESSAGES',
                                type: 'mention',
                                state: 'UNREAD',
                                createdAt: '2026-11-29T21:00:00Z',
                                payload: {},
                              },
                            },
                          ]
                        : [],
                      pageInfo: { hasNextPage: false, endCursor: null },
                    },
                  }
                : {}),
            },
          });
          observer.complete();
        })
    ),
  });
  const send = () => act(() => state.refresh?.());
  const mounted = render(
    <ApolloProvider client={apollo}>
      <MemoryRouter>
        <NativeInboxProvider>
          <Bell />
        </NativeInboxProvider>
      </MemoryRouter>
    </ApolloProvider>
  );
  try {
    await screen.findByRole('button', { name: 'Unread 1' });
    expect(calls).toEqual([false]);
    unread = 2;
    send();
    await screen.findByRole('button', { name: 'Unread 2' });
    expect(calls).toEqual([false, false]);

    fireEvent.click(screen.getByRole('button', { name: 'Unread 2' }));
    await screen.findByRole('dialog');
    await screen.findByText('notifications.purposes.mention');
    await waitFor(() => expect(calls).toEqual([false, false, true]));
    // Open: the bell follows the pushed count at once, the list stays as the person reads it (#10524), and nothing
    // newer than the list arrived, so nothing is offered.
    unread = 1;
    mention = false;
    send();
    await screen.findByRole('button', { name: 'Unread 1', hidden: true });
    expect(screen.getByText('notifications.purposes.mention')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /notifications\.newNotifications/ })).not.toBeInTheDocument();
    expect(calls).toEqual([false, false, true, true]);
  } finally {
    mounted.unmount();
    apollo.stop();
    state.client = undefined;
  }
});

it('offers newer notifications on the open panel and shows them only when asked (#10524)', async () => {
  // jsdom has no scrolling: the panel scrolls its list back to the top when the offer is taken.
  const scrollTo = vi.fn();
  Object.defineProperty(Element.prototype, 'scrollTo', { configurable: true, value: scrollTo });
  const matrix = createClient({ baseUrl: 'https://matrix.test' });
  state.client = matrix;
  const notice = (id: string, createdAt: string) => ({
    cursor: id,
    node: { id, category: 'MESSAGES', type: 'mention', state: 'UNREAD', createdAt, payload: {} },
  });
  const older = notice('9fd527da-8591-458f-8463-d843709fc089', '2026-11-29T21:00:00Z');
  const newer = notice('b1c5b3a4-5e1b-4f8e-9a52-7c1d2e3f4a5b', '2026-11-29T22:00:00Z');
  let edges = [older];
  const apollo = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          const showInbox = !!operation.variables.showInbox;
          observer.next({
            data: {
              viewer: { id: state.actorId, unread: { notifications: edges.length, byCategory: [] } },
              ...(showInbox ? { notifications: { edges, pageInfo: { hasNextPage: false, endCursor: null } } } : {}),
            },
          });
          observer.complete();
        })
    ),
  });
  const mounted = render(
    <ApolloProvider client={apollo}>
      <MemoryRouter>
        <NativeInboxProvider>
          <Bell />
        </NativeInboxProvider>
      </MemoryRouter>
    </ApolloProvider>
  );
  try {
    fireEvent.click(await screen.findByRole('button', { name: 'Unread 1' }));
    await screen.findByRole('dialog');
    await waitFor(() => expect(screen.getAllByText('notifications.purposes.mention')).toHaveLength(1));

    edges = [newer, older];
    act(() => state.refresh?.());
    const offer = await screen.findByRole('button', { name: /notifications\.newNotifications/ });
    await screen.findByRole('button', { name: 'Unread 2', hidden: true });
    expect(screen.getAllByText('notifications.purposes.mention')).toHaveLength(1);

    fireEvent.click(offer);
    await waitFor(() => expect(screen.getAllByText('notifications.purposes.mention')).toHaveLength(2));
    expect(screen.queryByRole('button', { name: /notifications\.newNotifications/ })).not.toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
  } finally {
    mounted.unmount();
    apollo.stop();
    state.client = undefined;
    Reflect.deleteProperty(Element.prototype, 'scrollTo');
  }
});

function Location() {
  return <output>{useLocation().pathname}</output>;
}

it('renders contact text with a permitted face and opens its current destination', async () => {
  const contact = '03851ac3-549d-4fce-afad-39237fd6c0e6';
  const privateActor = '452071d2-4280-46c4-989a-e2e1a05e4fb8';
  const id = '9fd527da-8591-458f-8463-d843709fc089';
  const calls: string[] = [];
  const viewer = { id: state.actorId, unread: { notifications: 1, byCategory: [] } };
  const notice = {
    id,
    category: 'MESSAGES',
    type: 'message_received',
    state: 'UNREAD',
    createdAt: '2026-11-29T21:00:00Z',
  };
  const apollo = new ApolloClient({
    cache: new InMemoryCache({ possibleTypes: { Node: ['User'], Actor: ['User'] } }),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          calls.push(operation.operationName);
          switch (operation.operationName) {
            case 'V2Inbox':
              observer.next({
                data: {
                  viewer,
                  ...(operation.variables.showInbox && {
                    notifications: {
                      pageInfo: { hasNextPage: false, endCursor: null },
                      edges: [
                        {
                          cursor: 'first',
                          node: {
                            ...notice,
                            payload: { refs: { actors: [contact] }, message: 'The **contact body**' },
                          },
                        },
                        {
                          cursor: 'second',
                          node: { ...notice, id: privateActor, payload: { refs: { actors: [privateActor] } } },
                        },
                      ],
                    },
                  }),
                },
              });
              break;
            case 'V2InboxFaces':
              expect(operation.variables.ids).toEqual([contact, privateActor]);
              observer.next({
                data: { viewer, readMeta: [{ id: contact, meta: { displayName: 'Contact Sender', avatar: [] } }] },
              });
              break;
            case 'V2MarkInbox':
              expect(operation.variables).toMatchObject({ ids: [id], state: 'READ' });
              observer.next({
                data: { markNotifications: { ...viewer, unread: { notifications: 0, byCategory: [] } } },
              });
              break;
            case 'V2InboxDestination':
              expect(operation.variables.id).toBe(contact);
              observer.next({ data: { viewer, node: { __typename: 'User', url: '/user/contact-sender' } } });
              break;
            default:
              throw new Error(operation.operationName);
          }
          observer.complete();
        })
    ),
  });
  const mounted = render(
    <ApolloProvider client={apollo}>
      <MemoryRouter>
        <NativeInboxProvider>
          <Bell />
          <Location />
        </NativeInboxProvider>
      </MemoryRouter>
    </ApolloProvider>
  );
  try {
    fireEvent.click(await screen.findByRole('button', { name: 'Unread 1' }));
    expect((await screen.findByText('contact body')).tagName).toBe('STRONG');
    expect(await screen.findByText('notifications.purposes.message_received · Contact Sender')).toBeVisible();
    expect(screen.getByText('notifications.purposes.message_received')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /Contact Sender/ }));
    expect(await screen.findByText('/user/contact-sender')).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls.filter(name => name === 'V2InboxFaces')).toHaveLength(1);
    expect(calls.filter(name => name === 'V2MarkInbox')).toHaveLength(1);
  } finally {
    mounted.unmount();
    apollo.stop();
  }
});

it.each([
  [{ msgtype: 'm.file', body: 'private-filename.pdf' }, 'Attachment'],
  [{ msgtype: 'm.image', body: 'A **meaningful caption**', filename: 'private-filename.pdf' }, 'meaningful caption'],
])('previews a room attachment through its Matrix event', async (content, shown) => {
  const room = '03851ac3-549d-4fce-afad-39237fd6c0e6';
  const message = '452071d2-4280-46c4-989a-e2e1a05e4fb8';
  const matrix = createClient({ baseUrl: 'https://matrix.test', userId: `@${state.actorId}:matrix.test` });
  const fetchRoomEvent = vi.spyOn(matrix, 'fetchRoomEvent').mockResolvedValue({ type: 'm.room.message', content });
  const payload = { refs: { rooms: [room], messages: [message] } };
  const notice = {
    id: message,
    type: 'mention',
    state: NotificationState.Unread,
    category: NotificationCategory.Messages,
    createdAt: '2026-11-29T21:00:00Z',
    payload,
  };
  function Item() {
    const { t } = useTranslation('crd-notifications');
    const { t: common } = useTranslation();
    return <>{notificationItem(notice, noticeContent(payload), undefined, matrix, t, common).description}</>;
  }
  render(<Item />);
  expect(await screen.findByText(shown)).toBeVisible();
  expect(screen.queryByText('private-filename.pdf')).not.toBeInTheDocument();
  expect(fetchRoomEvent).toHaveBeenCalledExactlyOnceWith(`!${room}:matrix.test`, `$${message}`);
});

it('opens a conversation notice in its chat and a comment notice at its post', () => {
  const [actor, room, message, post] = [
    '0b5b2f7e-6c1f-4a8e-9a43-2f4f0c7d1a11',
    '1c6c3f8f-7d2a-4b9f-8b54-3a5a1d8e2b22',
    '2d7d4a9a-8e3b-4caa-9c65-4b6b2e9f3c33',
    '3e8e5bab-9f4c-4dbb-8d76-5c7c3faa4d44',
  ];
  expect(noticeContent({ refs: { actors: [actor], rooms: [room], messages: [message] } })).toMatchObject({
    face: actor,
    destination: undefined,
    chat: room,
  });
  expect(noticeContent({ refs: { actors: [actor], rooms: [room], messages: [message], posts: [post] } })).toMatchObject(
    { face: actor, destination: post, chat: undefined }
  );
  expect(noticeContent({ refs: { actors: [actor] } })).toMatchObject({ destination: actor, chat: undefined });
});

it('opens the chat without dropping the page query, such as the selected phase', () => {
  const room = '0193a0c4-7b1e-7c2a-9d3f-5e6a7b8c9d0e';
  expect(chatSearch('?phase=B', room)).toBe(`?phase=B&chat=${room}`);
  expect(chatSearch('?chat=other&phase=B', room)).toBe(`?chat=${room}&phase=B`);
  expect(chatSearch('', room)).toBe(`?chat=${room}`);
});
