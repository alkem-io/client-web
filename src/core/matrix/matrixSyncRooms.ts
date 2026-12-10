const openRooms = new Map<symbol, string>();
const roomParameter = 'io.alkemio.rooms';
const listeners = new Set<() => void>();

const changed = () => {
  for (const listener of listeners) listener();
};

/** Keep a room in sync while any mounted surface is using it. */
export function retainMatrixSyncRoom(roomId: string) {
  const subscription = Symbol();
  openRooms.set(subscription, roomId);
  changed();
  return () => {
    if (openRooms.delete(subscription)) changed();
  };
}

/** Calls `listener` on every retain and release; the listener decides whether the room list differs. */
export function onMatrixSyncRoomsChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The BFF adds these rooms to the default conversation sync. The list is sorted,
 * so the same set of rooms always produces the same query.
 */
export function appendMatrixSyncRooms(query: URLSearchParams) {
  if (!openRooms.size && !query.has(roomParameter)) return;
  query.delete(roomParameter);
  for (const roomId of [...new Set(openRooms.values())].sort()) query.append(roomParameter, roomId);
}
