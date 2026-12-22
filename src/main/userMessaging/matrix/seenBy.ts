import { EVENT_REACTION, isMessageLike, type ParsedMessage, type RawEvent } from './matrixEvents';

type SeenBy = {
  readonly messageId: string;
  /** Matrix ids of the members who read it. */
  readonly readerIds: string[];
};

const byTime = (a: { readonly timestamp: number }, b: { readonly timestamp: number }) => a.timestamp - b.timestamp;

/**
 * The newest message of `ownUserId` that another member has read, and who read it. A member has read up to
 * their receipt or their own newest message or reaction, whichever is later: a receipt often points at a later
 * message, a reaction or an edit. A receipt for an event that is not loaded tells nothing. A member's call events
 * tell nothing either: the server sends the leave of someone who lost their connection.
 */
const seenByOf = (
  events: readonly RawEvent[],
  messages: readonly ParsedMessage[],
  ownUserId: string,
  /** The event each member's receipt points at, by Matrix user id. */
  receipts: ReadonlyMap<string, string | null>
): SeenBy | undefined => {
  // The live timeline keeps a message just sent where it was sent, before an older one that synced after it.
  const ordered = [...events].sort(byTime);
  const positions = new Map(ordered.map((event, index) => [event.eventId, index]));
  const newestBySender = new Map(
    ordered.flatMap((event, index) =>
      isMessageLike(event.type) || event.type === EVENT_REACTION ? [[event.sender, index] as const] : []
    )
  );
  const readUpTo = [...receipts]
    .filter(([userId]) => userId !== ownUserId)
    .map(([userId, eventId]) => ({
      userId,
      position: Math.max(positions.get(eventId ?? '') ?? -1, newestBySender.get(userId) ?? -1),
    }));
  const readersOf = ({ eventId }: ParsedMessage) =>
    readUpTo.filter(({ position }) => position >= (positions.get(eventId) ?? Number.POSITIVE_INFINITY));
  const seen = [...messages]
    .sort(byTime)
    .findLast(
      message => message.sender === ownUserId && !message.deleted && !message.call && readersOf(message).length > 0
    );
  return seen && { messageId: seen.eventId, readerIds: readersOf(seen).map(({ userId }) => userId) };
};

export type { SeenBy };
export { seenByOf };
