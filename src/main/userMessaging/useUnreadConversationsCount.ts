import type { ClientEvent, EventType, MatrixClient, MatrixEvent, Room, RoomEvent, RoomStateEvent } from 'matrix-js-sdk';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { useIncomingCallRooms } from './calls/incomingCallStore';
import {
  CLIENT_ROOM,
  CLIENT_SYNC,
  joinedConversationId,
  notificationCount,
  ROOM_UNREAD_NOTIFICATIONS,
} from './matrix/matrixRooms';
import { useUserMessagingContext } from './UserMessagingContext';

// Keep SDK values out of the eager bundle.
const roomListEvents = [
  CLIENT_ROOM as ClientEvent.Room,
  CLIENT_SYNC as ClientEvent.Sync,
  'accountData' as ClientEvent.AccountData,
  'Room.name' as RoomEvent.Name,
  'Room.myMembership' as RoomEvent.MyMembership,
  // The members of an opened room load outside sync.
  'RoomState.update' as RoomStateEvent.Update,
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
        const id = joinedConversationId(room, client);
        return id ? [{ id, room }] : [];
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

// The header badge and the phone Home row share one startup delay.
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

/**
 * How many conversations have unread messages, or a call the user has not dealt with.
 * `excludedConversationId` leaves one conversation out altogether, its call included.
 */
export const useUnreadConversationsCount = (excludedConversationId?: string | null) => {
  const { isEnabled, isOpen, selectedRoomId } = useUserMessagingContext();
  const ready = useSyncExternalStore(subscribeToStartupDelay, () => startupDelayPassed);

  useEffect(() => {
    if (isEnabled) startStartupDelay();
  }, [isEnabled]);

  const { rooms } = useNativeConversationRooms(isEnabled && (ready || isOpen));
  const subscribe = useCallback(
    (listener: () => void) => {
      for (const { room } of rooms) {
        room.on(ROOM_UNREAD_NOTIFICATIONS, listener);
      }
      return () => {
        for (const { room } of rooms) {
          room.off(ROOM_UNREAD_NOTIFICATIONS, listener);
        }
      };
    },
    [rooms]
  );
  const incomingCallRooms = useIncomingCallRooms();
  // Badges need the count already delivered by sync. The open chat panel owns preview history.
  return useSyncExternalStore(
    subscribe,
    () =>
      rooms.filter(
        ({ id, room }) =>
          id !== excludedConversationId &&
          ((id !== selectedRoomId && notificationCount(room) > 0) || incomingCallRooms.has(id))
      ).length
  );
};
