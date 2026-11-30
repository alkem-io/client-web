import type { ClientEvent, EventType, MatrixClient, MatrixEvent, Room, RoomEvent } from 'matrix-js-sdk';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { useIncomingCallRooms } from './calls/incomingCallStore';
import { displayedUnreadCount, useConversationSummaries } from './matrix/conversationSummaryStore';
import { CLIENT_ROOM, CLIENT_SYNC, nativeEntityId } from './matrix/matrixRooms';
import { useUserMessagingContext } from './UserMessagingContext';

// Keep SDK values out of the eager bundle.
const roomListEvents = [
  CLIENT_ROOM as ClientEvent.Room,
  CLIENT_SYNC as ClientEvent.Sync,
  'accountData' as ClientEvent.AccountData,
  'Room.name' as RoomEvent.Name,
  'Room.myMembership' as RoomEvent.MyMembership,
];

type ConversationSnapshot = {
  client: MatrixClient;
  rooms: { id: string; room: Room }[];
  direct: MatrixEvent | undefined;
};

export const useNativeConversationRooms = (isEnabled: boolean) => {
  const client = useMatrixClient();
  const [snapshot, setSnapshot] = useState<ConversationSnapshot>();

  useEffect(() => {
    if (!client || !isEnabled) return;
    // The SDK updates its store in place. Publish a new snapshot even though
    // the client reference stays the same.
    const updateRooms = () => {
      const rooms = client.getRooms().flatMap(room => {
        const id = nativeEntityId(room.roomId, '!', client);
        return id && room.getMyMembership() === 'join' ? [{ id, room }] : [];
      });
      setSnapshot({ client, rooms, direct: client.getAccountData('m.direct' as EventType.Direct) });
    };
    for (const event of roomListEvents) {
      client.on(event, updateRooms);
    }
    updateRooms();
    return () => {
      for (const event of roomListEvents) {
        client.off(event, updateRooms);
      }
    };
  }, [client, isEnabled]);

  const current = isEnabled && snapshot?.client === client ? snapshot : undefined;
  return { client, rooms: current?.rooms ?? [], direct: current?.direct, isLoading: !!client && isEnabled && !current };
};

const DELAY_MS = 2000;

// The delay keeps the conversation list, and the summary of each of its rooms, out of the app's first load. It runs
// once for the whole app, shared by every instance of the hook: the header badge and the phone Home row become ready
// together, and a hook mounted after the delay counts on its first render.
let startupDelayPassed = false;
let startupTimer: ReturnType<typeof setTimeout> | undefined;
const readyListeners = new Set<() => void>();

const subscribeToStartupDelay = (listener: () => void) => {
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
};

const startStartupDelay = () => {
  if (startupDelayPassed || startupTimer) return;
  startupTimer = setTimeout(() => {
    startupDelayPassed = true;
    for (const listener of readyListeners) listener();
  }, DELAY_MS);
};

export const useUnreadConversationsCount = () => {
  const { isEnabled, isOpen, selectedRoomId } = useUserMessagingContext();
  const ready = useSyncExternalStore(subscribeToStartupDelay, () => startupDelayPassed);

  useEffect(() => {
    if (isEnabled) startStartupDelay();
  }, [isEnabled]);

  const { rooms } = useNativeConversationRooms(isEnabled && (ready || isOpen));
  const roomIds = rooms.map(({ id }) => id);
  const summaries = useConversationSummaries(roomIds);
  // Conversations with unread messages or a call the user has not dealt with yet, not messages.
  const incomingCallRooms = useIncomingCallRooms();
  return roomIds.filter(
    roomId => displayedUnreadCount(summaries, roomId, selectedRoomId) > 0 || incomingCallRooms.has(roomId)
  ).length;
};
