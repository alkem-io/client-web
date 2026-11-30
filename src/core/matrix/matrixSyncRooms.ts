const openRooms = new Map<symbol, string>();
const roomParameter = 'io.alkemio.rooms';

/** Keep a room in sync while any mounted surface is using it. */
export function retainMatrixSyncRoom(roomId: string) {
  const subscription = Symbol();
  openRooms.set(subscription, roomId);
  return () => {
    openRooms.delete(subscription);
  };
}

/** The BFF adds these rooms to the default conversation sync. */
export function appendMatrixSyncRooms(query: URLSearchParams) {
  if (!openRooms.size && !query.has(roomParameter)) return;
  query.delete(roomParameter);
  for (const roomId of new Set(openRooms.values())) query.append(roomParameter, roomId);
}
