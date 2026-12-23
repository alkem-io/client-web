import { act, renderHook } from '@testing-library/react';
import {
  ClientEvent,
  createClient,
  EventType,
  MatrixEvent,
  NotificationCountType,
  Room,
  RoomStateEvent,
} from 'matrix-js-sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ActorType } from '@/core/apollo/generated/graphql-schema';
import { setActiveClient, setSessionEstablishing } from '@/core/matrix/activeClient';
import { useUnreadConversationsCount } from '@/main/userMessaging/useUnreadConversationsCount';
import { useUnifiedConversations } from './useUnifiedConversations';

const mocks = vi.hoisted(() => ({
  me: 'a40dcc42-d33c-435b-878d-d2524f63c222',
  selectedRoomId: null as string | null,
  summaries: new Map<string, { unreadCount: number; lastMessage?: unknown; pinned?: boolean; muted?: boolean }>(),
}));

vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: { id: mocks.me } }),
}));
vi.mock('@/main/userMessaging/UserMessagingContext', () => ({
  useUserMessagingContext: () => ({
    isEnabled: true,
    isOpen: true,
    newlyCreatedConversationId: null,
    selectedRoomId: mocks.selectedRoomId,
  }),
}));
vi.mock('./UnifiedChatProvider', () => ({ useUnifiedChatContext: () => ({ guidanceVcId: null }) }));
vi.mock('@/main/userMessaging/matrix/conversationSummaryStore', async importOriginal => ({
  ...(await importOriginal<typeof import('@/main/userMessaging/matrix/conversationSummaryStore')>()),
  useConversationSummaries: () => mocks.summaries,
}));

const me = `@${mocks.me}:test.example`;
const peer = '6f8a6edc-1b3f-4b02-80f2-6cd416e5a428';
const matrixPeer = `@${peer}:test.example`;
const directId = 'e72ccb1f-a775-4558-beed-8c9065c02e56';
const groupId = 'ac7bab56-b8be-4632-b0bd-9f9bb2d502b3';
const pendingId = '9d2eaab3-94e1-4254-8e07-9b24bbdc494b';
const contentId = '3b0e5a4c-6d1f-4c6e-9a57-2f1c8f0d7b11';
const spaceId = '5c9d2f7e-8a31-4b6d-b0c4-7e2a9d1f3c55';
const at = Date.parse('2026-01-01T00:00:00Z');

const makeClient = () => createClient({ baseUrl: 'https://test.example', userId: me });
type Client = ReturnType<typeof makeClient>;

const storeRoom = (client: Client, id: string, membership: string, name?: string, host = 'test.example') => {
  const room = new Room(`!${id}:${host}`, client, me);
  const members = [
    [me, 'Me'],
    [matrixPeer, 'Morgan'],
  ].map(
    ([userId, displayName]) =>
      new MatrixEvent({
        type: EventType.RoomMember,
        room_id: room.roomId,
        state_key: userId,
        sender: userId,
        origin_server_ts: at,
        content: { membership: userId === me ? membership : 'join', displayname: displayName },
      })
  );
  room.currentState.setStateEvents(
    name
      ? [
          ...members,
          new MatrixEvent({ type: EventType.RoomName, room_id: room.roomId, state_key: '', content: { name } }),
        ]
      : members
  );
  room.updateMyMembership(membership);
  room.recalculate();
  client.store.storeRoom(room);
  return room;
};

afterEach(() => {
  act(() => {
    setActiveClient(null);
    setSessionEstablishing(false);
  });
  mocks.selectedRoomId = null;
  mocks.summaries.clear();
});

describe('useUnifiedConversations', () => {
  it('waits for the platform Matrix sync instead of listing legacy GraphQL rooms', () => {
    setSessionEstablishing(true);
    const { result } = renderHook(useUnifiedConversations);

    expect(result.current).toMatchObject({ conversations: [], totalUnreadCount: 0, isLoading: true });

    act(() => setSessionEstablishing(false));
    expect(result.current.isLoading).toBe(false);
  });

  it('lists a new room on the same SDK client as soon as sync delivers it', () => {
    const client = makeClient();
    setActiveClient(client);
    const { result } = renderHook(useUnifiedConversations);
    expect(result.current.conversations).toEqual([]);

    act(() => {
      const room = storeRoom(client, groupId, 'join', 'New conversation');
      client.emit(ClientEvent.Room, room);
    });

    expect(result.current.conversations).toMatchObject([
      { id: groupId, roomId: groupId, displayName: 'New conversation' },
    ]);
  });

  it('lists the members of a room that load after sync', async () => {
    const client = makeClient();
    const room = new Room(`!${groupId}:test.example`, client, me, { lazyLoadMembers: true });
    client.reEmitter.reEmit(room, [RoomStateEvent.Update]);
    room.updateMyMembership('join');
    client.store.storeRoom(room);
    vi.spyOn(client, 'members').mockResolvedValue({
      chunk: [
        {
          type: EventType.RoomMember,
          event_id: '$member',
          room_id: room.roomId,
          state_key: matrixPeer,
          sender: matrixPeer,
          origin_server_ts: at,
          content: { membership: 'join', displayname: 'Morgan' },
        },
      ],
    } as never);
    setActiveClient(client);
    const { result } = renderHook(useUnifiedConversations);
    expect(result.current.conversations[0].members).toEqual([]);

    await act(() => room.loadMembersIfNeeded());

    expect(result.current.conversations[0].members).toMatchObject([{ id: peer, displayName: 'Morgan' }]);
  });

  it('lists joined native rooms and updates direct identity, previews and badges from sync', () => {
    const client = makeClient();
    const direct = storeRoom(client, directId, 'join');
    const group = storeRoom(client, groupId, 'join', 'Project group');
    const pending = storeRoom(client, pendingId, 'invite');
    direct.setUnreadNotificationCount(NotificationCountType.Total, 3);
    group.setUnreadNotificationCount(NotificationCountType.Total, 1);
    pending.setUnreadNotificationCount(NotificationCountType.Total, 9);
    storeRoom(client, '7f9ca40e-53db-4934-8408-717dfd44917e', 'join', 'Remote', 'remote.example');
    setActiveClient(client);
    mocks.summaries.set(directId, {
      unreadCount: 3,
      lastMessage: { eventId: '$last', sender: matrixPeer, body: 'Latest message', timestamp: at + 1, reactions: [] },
    });
    mocks.summaries.set(groupId, { unreadCount: 1 });
    mocks.summaries.set(pendingId, { unreadCount: 9 });

    const { result, rerender } = renderHook(() => ({
      list: useUnifiedConversations(),
      badge: useUnreadConversationsCount(),
    }));

    expect(result.current.list.conversations.map(room => room.id)).toEqual([directId, groupId]);
    expect(result.current.list.conversations[0].isGroup).toBe(true);
    expect(result.current.badge).toBe(2);

    act(() => {
      const event = new MatrixEvent({ type: EventType.Direct, content: { [matrixPeer]: [direct.roomId] } });
      client.store.storeAccountDataEvents([event]);
      client.emit(ClientEvent.AccountData, event);
    });

    expect(result.current.list.conversations).toMatchObject([
      {
        id: directId,
        roomId: directId,
        displayName: 'Morgan',
        isGroup: false,
        unreadCount: 3,
        createdDate: new Date(at),
        members: [
          { id: mocks.me, type: ActorType.User, displayName: 'Me' },
          { id: peer, type: undefined, displayName: 'Morgan' },
        ],
        lastMessage: { id: '$last', message: 'Latest message', sender: { id: peer, displayName: 'Morgan' } },
      },
      { id: groupId, roomId: groupId, isGroup: true, displayName: 'Project group', roomDisplayName: 'Project group' },
    ]);
    expect(result.current.list.totalUnreadCount).toBe(2);

    mocks.selectedRoomId = directId;
    rerender();
    expect(result.current.list.totalUnreadCount).toBe(1);
    expect(result.current.badge).toBe(1);
  });

  it('lists only conversations: a room of a Space that a page keeps in sync is not one', () => {
    const client = makeClient();
    const direct = storeRoom(client, directId, 'join');
    const group = storeRoom(client, groupId, 'join', 'Project group');
    // The updates room of the open Space, as the platform serves it: named after the Space and placed in it.
    const content = storeRoom(client, contentId, 'join', 'TEST Space Phoenix');
    const space = `!${spaceId}:test.example`;
    content.currentState.setStateEvents([
      new MatrixEvent({
        type: EventType.SpaceParent,
        room_id: content.roomId,
        state_key: space,
        content: { via: ['test.example'], canonical: true },
      }),
      new MatrixEvent({
        type: 'io.alkemio.room_context',
        room_id: content.roomId,
        state_key: '',
        content: { owning_space_id: space },
      }),
    ]);
    for (const room of [direct, group, content]) room.setUnreadNotificationCount(NotificationCountType.Total, 1);
    const event = new MatrixEvent({ type: EventType.Direct, content: { [matrixPeer]: [direct.roomId] } });
    client.store.storeAccountDataEvents([event]);
    setActiveClient(client);
    for (const id of [directId, groupId, contentId]) mocks.summaries.set(id, { unreadCount: 1 });

    const { result } = renderHook(() => ({
      list: useUnifiedConversations(),
      badge: useUnreadConversationsCount(),
    }));

    expect(result.current.list.conversations.map(({ id, isGroup }) => ({ id, isGroup }))).toEqual([
      { id: directId, isGroup: false },
      { id: groupId, isGroup: true },
    ]);
    expect(result.current.list.totalUnreadCount).toBe(2);
    expect(result.current.badge).toBe(2);

    // The SDK keeps the room after the page that showed it is gone, and a later sync still reaches the list.
    act(() => {
      content.setUnreadNotificationCount(NotificationCountType.Total, 5);
      client.emit(ClientEvent.Room, content);
    });
    expect(result.current.list.conversations.map(({ id }) => id)).toEqual([directId, groupId]);
    expect(result.current.badge).toBe(2);
  });

  it('shows a group avatar through the authenticated v1 media request (PX-GAP-18)', async () => {
    const client = makeClient();
    const room = storeRoom(client, groupId, 'join', 'Project group');
    room.currentState.setStateEvents([
      new MatrixEvent({
        type: EventType.RoomAvatar,
        room_id: room.roomId,
        state_key: '',
        sender: me,
        content: { url: 'mxc://test.example/group-photo' },
      }),
    ]);
    const request = vi.spyOn(client.http, 'authedRequest').mockResolvedValue(new Blob(['png']) as never);
    URL.createObjectURL ??= () => '';
    URL.revokeObjectURL ??= () => undefined;
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:group-photo');
    setActiveClient(client);

    const { result } = renderHook(useUnifiedConversations);

    await vi.waitFor(() => expect(result.current.conversations[0]?.avatarUri).toBe('blob:group-photo'));
    expect(request).toHaveBeenCalledWith(
      'GET',
      '/media/download/test.example/group-photo',
      undefined,
      undefined,
      expect.objectContaining({ prefix: '/_matrix/client/v1', rawResponseBody: true })
    );
    vi.restoreAllMocks();
  });

  it("flags a conversation the user pinned, from its room's summary", () => {
    const client = makeClient();
    storeRoom(client, groupId, 'join', 'Pinned group');
    setActiveClient(client);
    mocks.summaries.set(groupId, { unreadCount: 0, pinned: true });

    const { result } = renderHook(useUnifiedConversations);

    expect(result.current.conversations).toMatchObject([{ id: groupId, userPinned: true }]);
  });

  it("flags a conversation the user muted, from its room's summary", () => {
    const client = makeClient();
    storeRoom(client, groupId, 'join', 'Muted group');
    setActiveClient(client);
    mocks.summaries.set(groupId, { unreadCount: 0, muted: true });

    const { result } = renderHook(useUnifiedConversations);

    expect(result.current.conversations).toMatchObject([{ id: groupId, userMuted: true }]);
  });

  it('a room with no summary yet is not muted', () => {
    const client = makeClient();
    storeRoom(client, groupId, 'join', 'New group');
    setActiveClient(client);

    const { result } = renderHook(useUnifiedConversations);

    expect(result.current.conversations).toMatchObject([{ id: groupId, userMuted: false }]);
  });
});
