import type { ParsedMessage, RawEvent } from './matrixEvents';

type SeenBy = {
  readonly messageId: string;
  /** Matrix ids of the members who read it. */
  readonly readerIds: string[];
};

/**
 * The newest message of `ownUserId` that another member has read, and who read it. A member has read up to
 * their receipt or their own newest event, whichever is later in `events` (oldest first): a receipt often points
 * at a later message, a reaction or an edit. A receipt for an event that is not loaded tells nothing.
 */
const seenByOf = (
  events: readonly RawEvent[],
  messages: readonly ParsedMessage[],
  ownUserId: string,
  /** The event each member's receipt points at, by Matrix user id. */
  receipts: ReadonlyMap<string, string | null>
): SeenBy | undefined => {
  const positions = new Map(events.map((event, index) => [event.eventId, index]));
  const newestBySender = new Map(events.map((event, index) => [event.sender, index]));
  const readUpTo = [...receipts]
    .filter(([userId]) => userId !== ownUserId)
    .map(([userId, eventId]) => ({
      userId,
      position: Math.max(positions.get(eventId ?? '') ?? -1, newestBySender.get(userId) ?? -1),
    }));
  const readersOf = ({ eventId }: ParsedMessage) =>
    readUpTo.filter(({ position }) => position >= (positions.get(eventId) ?? Number.POSITIVE_INFINITY));
  const seen = messages.findLast(
    message => message.sender === ownUserId && !message.deleted && !message.call && readersOf(message).length > 0
  );
  return seen && { messageId: seen.eventId, readerIds: readersOf(seen).map(({ userId }) => userId) };
};

export type { SeenBy };
export { seenByOf };
