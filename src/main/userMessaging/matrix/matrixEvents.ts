import { MAX_WAVEFORM_VALUE, type MessageAttachment } from '@/crd/components/comment/types';
import { mapMatrixMessageAttachments } from '../models';

/**
 * Pure projections of raw Matrix events into conversation messages, following
 * the same rules matrix-adapter applies when it serves conversation history,
 * so the browser renders what the GraphQL path rendered.
 */

const EVENT_MESSAGE = 'm.room.message';
const EVENT_STICKER = 'm.sticker';
const EVENT_REACTION = 'm.reaction';
// Sent once by whoever starts a call; only a 1:1 call rings (`ring`), a group call notifies.
const EVENT_RTC_NOTIFICATION = 'org.matrix.msc4075.rtc.notification';
const EVENT_CALL_NOTIFY = 'org.matrix.msc4075.call.notify';
// One per device in a call: the older state event is empty once the device left, the newer one says so.
const EVENT_CALL_MEMBER = 'org.matrix.msc3401.call.member';
const EVENT_RTC_MEMBER = 'org.matrix.msc4143.rtc.member';
// The person rung turns the call down; it references the ring.
const EVENT_RTC_DECLINE = 'org.matrix.msc4310.rtc.decline';
// The call SDK's own default and cap for how long a ring rings.
const DEFAULT_RING_LIFETIME_MS = 30_000;
const MAX_RING_LIFETIME_MS = 90_000;
const EVENT_REDACTION = 'm.room.redaction';
const MEDIA_MSGTYPES = new Set(['m.image', 'm.file', 'm.video', 'm.audio']);

type RawEvent = {
  readonly eventId: string;
  /** The transaction an event of ours was sent in by this session: the same before and after the server gives it its id. */
  readonly txnId?: string;
  /** An event of ours still being sent: `eventId` is temporary, so nothing may be aimed at it. */
  readonly pending?: boolean;
  /** An event of ours that sync has not delivered back yet: `timestamp` is this device's time, not the server's. */
  readonly unsynced?: boolean;
  readonly type: string;
  readonly sender: string;
  readonly timestamp: number;
  readonly content: Record<string, unknown>;
  readonly redacts?: string;
  /** Set on an event the server has already stripped (`redacted_because`). */
  readonly unsigned?: { readonly redacted_because?: unknown };
};

/** A media reference as the event carries it; resolved to an attachment elsewhere. */
type MediaRef = {
  /** Present only for media hosted on this homeserver. */
  readonly externalReference?: string;
  readonly displayName: string;
  readonly mimeType?: string;
  readonly size?: number;
  readonly width?: number;
  readonly height?: number;
  readonly voice?: MessageAttachment['voice'];
};

type ParsedReaction = {
  readonly eventId: string;
  readonly emoji: string;
  readonly timestamp: number;
  readonly sender: string;
};

/** What became of a 1:1 ring, as far as the loaded events tell. */
type CallOutcome = 'ringing' | 'unanswered' | 'declined' | 'answered';

type ParsedCall = {
  readonly outcome: CallOutcome;
  /** An answered call's length, when the leave that ended it is loaded. */
  readonly durationMs?: number;
};

type ParsedMessage = {
  readonly eventId: string;
  /** The transaction it was sent in by this session: an identity that outlives the temporary `eventId`. */
  readonly txnId?: string;
  /** Still being sent: `eventId` is temporary until the server answers. */
  readonly pending?: boolean;
  /** Not delivered back by sync yet: `timestamp` is this device's time. */
  readonly unsynced?: boolean;
  readonly body: string;
  /** The root of the thread this message belongs to (`m.thread`). */
  readonly threadRoot?: string;
  readonly timestamp: number;
  readonly sender: string;
  readonly media?: MediaRef;
  readonly reactions: ParsedReaction[];
  /** Set only on the entry a call makes in the timeline: a 1:1 ring once it has stopped ringing, a group call from its start. */
  readonly call?: ParsedCall;
  /** The event this message replies to (`m.in_reply_to`). */
  readonly replyToEventId?: string;
  /** When the newest applied edit was sent. */
  readonly editedAt?: number;
  /** The sender deleted it: it keeps its place, with no body, attachment or reactions. */
  readonly deleted?: boolean;
} & RichText;

/** Set together, and only on a message sent in the HTML format. */
type RichText = {
  /** The message as HTML (`formatted_body`), as its writer's client sent it: not sanitised. */
  readonly formattedBody?: string;
  /** The Matrix ids of the people the message declares it mentions (`m.mentions.user_ids`). */
  readonly mentionedUserIds?: readonly string[];
  /** The message mentions the whole room (`m.mentions.room`), which is never a person. */
  readonly mentionsRoom?: boolean;
};

/**
 * Calls are a beta: where call controls do not show (`withCalls` off), a call
 * is no entry either, so a call the user never heard ring is never missed.
 */
type EntryOptions = {
  readonly withCalls?: boolean;
  /**
   * A group conversation: the entry is the call its start announced, with its length once it is over.
   * Never a ring, which any member could send there to fake a missed call.
   */
  readonly inGroup?: boolean;
  /** The time a ring's outcome is judged at. */
  readonly now?: number;
};

type Timed = { readonly timestamp: number; readonly unsynced?: boolean };

/**
 * Oldest first by the server's time. An event of ours that sync has not delivered back is the newest there is
 * and carries this device's time, so it goes last whatever that time says.
 */
const byServerTime = (a: Timed, b: Timed): number =>
  Number(a.unsynced ?? false) - Number(b.unsynced ?? false) || (a.unsynced ? 0 : a.timestamp - b.timestamp);

const isMessageLike = (type: string): boolean => type === EVENT_MESSAGE || type === EVENT_STICKER;

const isRing = (event: RawEvent): boolean =>
  (event.type === EVENT_RTC_NOTIFICATION && event.content.notification_type === 'ring') ||
  (event.type === EVENT_CALL_NOTIFY && event.content.notify_type === 'ring');

// Sent once by whoever joins an empty group call.
const isGroupCallStart = (event: RawEvent): boolean =>
  (event.type === EVENT_RTC_NOTIFICATION && event.content.notification_type === 'notification') ||
  (event.type === EVENT_CALL_NOTIFY && event.content.notify_type === 'notify');

const callMembershipOf = (event: Pick<RawEvent, 'type' | 'content'>): 'join' | 'leave' | undefined => {
  if (event.type === EVENT_CALL_MEMBER) {
    return Object.keys(event.content).length > 0 ? 'join' : 'leave';
  }
  if (event.type === EVENT_RTC_MEMBER) {
    const membership = (event.content.member as Record<string, unknown> | undefined)?.membership;
    return membership === 'join' || membership === 'leave' ? membership : undefined;
  }
  return undefined;
};

const ringEndOf = (ring: RawEvent): number => {
  const { lifetime } = ring.content;
  const ms =
    typeof lifetime === 'number' && lifetime > 0 ? Math.min(lifetime, MAX_RING_LIFETIME_MS) : DEFAULT_RING_LIFETIME_MS;
  return ring.timestamp + ms;
};

const isDeclineOf = (event: RawEvent, ring: RawEvent): boolean =>
  event.type === EVENT_RTC_DECLINE &&
  event.sender !== ring.sender &&
  (event.content['m.relates_to'] as Record<string, unknown> | undefined)?.event_id === ring.eventId;

/**
 * Whether `event`, in the room a call is ringing in, ends that ring for the current user: the person
 * who started it leaves, the current user joins it on any device, or the call is turned down.
 */
const endsRing = (event: Pick<RawEvent, 'type' | 'sender' | 'content'>, ringer: string, ownUserId: string): boolean => {
  const membership = callMembershipOf(event);
  return (
    (membership === 'leave' && event.sender === ringer) ||
    (membership === 'join' && event.sender === ownUserId) ||
    (event.type === EVENT_RTC_DECLINE && event.sender !== ringer)
  );
};

/**
 * What became of `ring`, judged by the events after it (oldest first): answered
 * once someone else joins before the ringer leaves, even after the ring stopped,
 * lasting until either of the two leaves; declined when the person rung turns it
 * down; unanswered once the ringer has left or the ring's lifetime has passed;
 * ringing until then.
 */
const callOf = (ring: RawEvent, newer: readonly RawEvent[], now: number): ParsedCall => {
  const end = ringEndOf(ring);
  let answer: RawEvent | undefined;
  let declined = false;
  let ringerLeft = false;
  for (const event of newer) {
    const membership = callMembershipOf(event);
    if (answer) {
      if (membership === 'leave' && (event.sender === ring.sender || event.sender === answer.sender)) {
        return { outcome: 'answered', durationMs: event.timestamp - answer.timestamp };
      }
    } else if (membership === 'join' && event.sender !== ring.sender && !declined && !ringerLeft) {
      answer = event;
    } else if (membership === 'leave' && event.sender === ring.sender) {
      ringerLeft = true;
    } else if (isDeclineOf(event, ring)) {
      declined = true;
    }
  }
  if (answer) {
    return { outcome: 'answered' };
  }
  if (declined) {
    return { outcome: 'declined' };
  }
  return { outcome: ringerLeft || now >= end ? 'unanswered' : 'ringing' };
};

/**
 * The group call `start` announced, judged by the events after it (oldest first): it ran until the
 * last person in it left. Its length is left out while it runs, or when that leave is not loaded.
 */
const groupCallOf = (start: RawEvent, newer: readonly RawEvent[]): ParsedCall => {
  // Whoever announces the call joined it just before.
  const inCall = new Set([start.sender]);
  for (const event of newer) {
    const membership = callMembershipOf(event);
    if (membership === 'join') {
      inCall.add(event.sender);
    } else if (membership === 'leave' && inCall.delete(event.sender) && inCall.size === 0) {
      return { outcome: 'answered', durationMs: event.timestamp - start.timestamp };
    }
  }
  return { outcome: 'answered' };
};

/**
 * The entry a call event makes, if it makes one: in a 1:1 conversation a ring, once it has stopped
 * ringing (what becomes of it is not known until then); in a group the start of a call.
 */
const callEntryOf = (
  event: RawEvent,
  newer: readonly RawEvent[],
  now: number,
  inGroup: boolean
): ParsedMessage | undefined => {
  if (inGroup ? !isGroupCallStart(event) : !isRing(event)) {
    return undefined;
  }
  const call = inGroup ? groupCallOf(event, newer) : callOf(event, newer, now);
  if (call.outcome === 'ringing') {
    return undefined;
  }
  return { eventId: event.eventId, body: '', timestamp: event.timestamp, sender: event.sender, reactions: [], call };
};

/**
 * When the soonest of the rings among `events` (oldest first) that still ring
 * stops ringing, if any does: it becomes an entry then.
 */
const ringingUntil = (events: readonly RawEvent[], now: number): number | undefined => {
  let until: number | undefined;
  for (const [index, event] of events.entries()) {
    if (isRing(event) && ringEndOf(event) > now && callOf(event, events.slice(index + 1), now).outcome === 'ringing') {
      until = Math.min(until ?? ringEndOf(event), ringEndOf(event));
    }
  }
  return until;
};

/** A ring still ringing, and whether its caller started a voice or a video call. */
type RingingRing = {
  readonly eventId: string;
  readonly media: 'voice' | 'video';
};

/** The newest ring among `events` (oldest first) from someone other than `ownUserId` that still rings, if any. */
/** When the newest ring from someone else was sent, if one is loaded. */
const newestRingAt = (events: readonly RawEvent[], ownUserId: string): number | undefined =>
  events.findLast(event => isRing(event) && event.sender !== ownUserId)?.timestamp;

const ringingRingOf = (events: readonly RawEvent[], ownUserId: string, now: number): RingingRing | undefined => {
  for (let index = events.length - 1; index >= 0; index--) {
    const event = events[index];
    if (
      isRing(event) &&
      event.sender !== ownUserId &&
      callOf(event, events.slice(index + 1), now).outcome === 'ringing'
    ) {
      return { eventId: event.eventId, media: event.content['m.call.intent'] === 'audio' ? 'voice' : 'video' };
    }
  }
  return undefined;
};

const serverNameOf = (userId: string): string => userId.slice(userId.indexOf(':') + 1);

/** The Alkemio actor id is the Matrix localpart. */
const actorIdOf = (userId: string): string => userId.slice(1, userId.indexOf(':'));

// Event metadata is written by room members; retain only usable dimensions.
const MAX_INT = 2_147_483_647;

const positiveInt = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= MAX_INT ? value : undefined;

const VOICE_MARKER = 'org.matrix.msc3245.voice';
const VOICE_AUDIO = 'org.matrix.msc1767.audio';

/**
 * Element's voice message (MSC3245 marker on `m.audio`, MSC1767 audio metadata).
 * Unusable metadata is dropped field by field; the message stays a voice message.
 */
const voiceOf = (content: Record<string, unknown>): MessageAttachment['voice'] => {
  if (content.msgtype !== 'm.audio' || !content[VOICE_MARKER]) {
    return undefined;
  }
  const raw = content[VOICE_AUDIO];
  const audio =
    raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : undefined;
  const waveform = audio?.waveform;
  return {
    durationMs: positiveInt(audio?.duration),
    waveform:
      Array.isArray(waveform) &&
      waveform.every(value => Number.isInteger(value) && value >= 0 && value <= MAX_WAVEFORM_VALUE)
        ? waveform
        : [],
  };
};

/** The inverse of `voiceOf`: what an `m.audio` event carries to be a voice message. */
const voiceKeys = ({ durationMs, waveform }: NonNullable<MessageAttachment['voice']>): object => ({
  info: { duration: durationMs },
  [VOICE_AUDIO]: { duration: durationMs, waveform },
  [VOICE_MARKER]: {},
});

const extractMedia = (event: RawEvent, homeserver: string): MediaRef | undefined => {
  const { content } = event;
  if (event.type !== EVENT_STICKER && !MEDIA_MSGTYPES.has(content.msgtype as string)) {
    return undefined;
  }
  const [attachment] = mapMatrixMessageAttachments(content, homeserver, undefined, event.type);
  if (!attachment?.id) {
    return undefined;
  }
  return {
    externalReference: attachment.id,
    displayName: attachment.displayName,
    mimeType: attachment.mimeType,
    size: positiveInt(attachment.size),
    width: positiveInt(attachment.width),
    height: positiveInt(attachment.height),
    voice: voiceOf(content),
  };
};

const editTarget = (event: RawEvent) => {
  const relation = event.content['m.relates_to'] as { rel_type?: unknown; event_id?: unknown } | undefined;
  return relation?.rel_type === 'm.replace' && typeof relation.event_id === 'string' ? relation.event_id : undefined;
};

/**
 * Message-like events become messages carrying their body verbatim; blank ones
 * (no body, no attachment) are skipped, and reactions attach to the message they
 * annotate. A deleted message keeps its place, without its edits or reactions.
 * A call becomes an entry at its time.
 */
const projectMessages = (
  events: RawEvent[],
  homeserver: string,
  { withCalls = false, inGroup = false, now = Date.now() }: EntryOptions = {}
): ParsedMessage[] => {
  // Calls and messages in event order; a message is kept by id so a later edit replaces it in place.
  const order: (ParsedMessage | string)[] = [];
  const byId = new Map<string, ParsedMessage>();
  const redactions = events.filter(event => event.type === EVENT_REDACTION);
  const targetOf = (redaction: RawEvent) => redaction.redacts ?? redaction.content.redacts;
  // When each loaded redaction was sent, by the event it redacts.
  const redacted = new Map(redactions.map(redaction => [targetOf(redaction), redaction.timestamp]));
  const loaded = new Map(events.map(event => [event.eventId, event]));
  // The server strips a deleted message's edits along with it, and a stripped edit no longer says what it edits.
  // It is told by its sender deleting another message after it: an older one of theirs, or one not loaded (older
  // than the events loaded). Any other stripped message was deleted by a redaction not loaded.
  const isStrippedEdit = (event: RawEvent) =>
    redactions.some(redaction => {
      const target = targetOf(redaction);
      if (
        typeof target !== 'string' ||
        target === event.eventId ||
        redaction.sender !== event.sender ||
        redaction.timestamp <= event.timestamp
      ) {
        return false;
      }
      const original = loaded.get(target);
      return (
        !original ||
        (isMessageLike(original.type) && original.sender === event.sender && original.timestamp < event.timestamp)
      );
    });

  for (const [index, event] of events.entries()) {
    const call = withCalls ? callEntryOf(event, events.slice(index + 1), now, inGroup) : undefined;
    if (call) {
      order.push(call);
      continue;
    }
    if (!isMessageLike(event.type) || editTarget(event)) continue;
    if (redacted.has(event.eventId) || (event.unsigned?.redacted_because && !isStrippedEdit(event))) {
      const { eventId, txnId, timestamp, sender } = event;
      byId.set(eventId, { eventId, txnId, body: '', timestamp, sender, reactions: [], deleted: true });
      order.push(eventId);
      continue;
    }
    const message = parseMessage(event, homeserver);
    if (message) {
      byId.set(message.eventId, message);
      order.push(message.eventId);
    }
  }

  for (const event of events) {
    const target = editTarget(event);
    if (!target || redacted.has(event.eventId)) continue;
    const original = byId.get(target);
    const content = event.content['m.new_content'] as Record<string, unknown> | undefined;
    if (original?.sender === event.sender && !original.deleted && typeof content?.body === 'string' && content.body) {
      byId.set(original.eventId, {
        ...original,
        body: content.body,
        ...NO_RICH_TEXT,
        ...richTextOf(content),
        editedAt: event.timestamp,
      });
    }
  }

  for (const event of events) {
    if (event.type !== EVENT_REACTION || redacted.has(event.eventId)) {
      continue;
    }
    const relation = (event.content['m.relates_to'] ?? {}) as Record<string, unknown>;
    const parent = typeof relation.event_id === 'string' ? byId.get(relation.event_id) : undefined;
    if (parent && !parent.deleted) {
      parent.reactions.push({
        eventId: event.eventId,
        emoji: typeof relation.key === 'string' ? relation.key : '',
        timestamp: event.timestamp,
        sender: event.sender,
      });
    }
  }

  return order.flatMap(entry => (typeof entry === 'string' ? (byId.get(entry) ?? []) : entry));
};

const replyToEventIdOf = (content: Record<string, unknown>): string | undefined => {
  const relation = content['m.relates_to'] as Record<string, unknown> | undefined;
  const eventId = (relation?.['m.in_reply_to'] as Record<string, unknown> | undefined)?.event_id;
  return typeof eventId === 'string' && eventId !== '' ? eventId : undefined;
};

/** How a reply fallback opens: `> <@user:server> …`, or `> * <@user:server> …` for an emote. */
const REPLY_FALLBACK_START = /^> (\* )?<@[^>]+>/;

/**
 * Older clients (Element among them) quote the parent at the top of a reply's
 * body: lines starting with `>`, the first naming the parent's sender, then a
 * blank line. The parent is shown from the relation instead, so the quote is
 * dropped. A quote the author typed themselves stays: it has no sender, or no
 * blank line after it. So does a body that would be left with nothing.
 */
const stripReplyFallback = (body: string): string => {
  if (!REPLY_FALLBACK_START.test(body)) {
    return body;
  }
  const lines = body.split('\n');
  const quoted = lines.findIndex(line => !line.startsWith('>'));
  if (quoted === -1 || lines[quoted] !== '') {
    return body;
  }
  return lines.slice(quoted + 1).join('\n') || body;
};

const NO_RICH_TEXT: RichText = { formattedBody: undefined, mentionedUserIds: undefined, mentionsRoom: undefined };

/**
 * The HTML body and the people a message declares. A message without an HTML body still declares its
 * people, as a mention sent before mentions were HTML does: its text links to them, and an edit of it
 * keeps them as mentions.
 */
const richTextOf = (content: Record<string, unknown>): RichText => {
  const mentions = (content['m.mentions'] ?? {}) as { user_ids?: unknown; room?: unknown };
  const mentionedUserIds = Array.isArray(mentions.user_ids)
    ? mentions.user_ids.filter((id): id is string => typeof id === 'string')
    : [];
  if (content.format !== 'org.matrix.custom.html' || typeof content.formatted_body !== 'string') {
    return mentionedUserIds.length > 0 ? { mentionedUserIds } : {};
  }
  return { formattedBody: content.formatted_body, mentionedUserIds, mentionsRoom: mentions.room === true };
};

const parseMessage = (event: RawEvent, homeserver: string): ParsedMessage | undefined => {
  const media = extractMedia(event, homeserver);
  // A sticker's body is alt-text for its image, never message text.
  const isSticker = event.type === EVENT_STICKER;
  const relation = event.content['m.relates_to'] as { rel_type?: unknown; event_id?: unknown } | undefined;
  const threadRoot =
    relation?.rel_type === 'm.thread' && typeof relation.event_id === 'string' ? relation.event_id : undefined;
  // A reply is a plain message or one in a thread; any other relation (an edit, a reaction) is not one.
  const replyToEventId = relation?.rel_type === undefined || threadRoot ? replyToEventIdOf(event.content) : undefined;
  const rawBody = !isSticker && typeof event.content.body === 'string' ? event.content.body : '';
  const body = replyToEventId ? stripReplyFallback(rawBody) : rawBody;
  if (body === '' && !media) {
    return undefined;
  }
  return {
    eventId: event.eventId,
    txnId: event.txnId,
    ...(event.pending ? { pending: true } : {}),
    ...(event.unsynced ? { unsynced: true } : {}),
    body,
    timestamp: event.timestamp,
    sender: event.sender,
    media,
    reactions: [],
    replyToEventId,
    ...(threadRoot ? { threadRoot } : {}),
    ...(isSticker ? {} : richTextOf(event.content)),
  };
};

/**
 * The newest non-blank message or call entry among `events` (oldest first), if any. An edit is
 * never one: the message it edits is, with the edits loaded after it applied. A deleted message
 * is not one either: the message before it is.
 */
const lastMessageOf = (
  events: RawEvent[],
  homeserver: string,
  options: EntryOptions = {}
): ParsedMessage | undefined => {
  const { withCalls = false, inGroup = false, now = Date.now() } = options;
  for (let index = events.length - 1; index >= 0; index--) {
    const event = events[index];
    const call = withCalls ? callEntryOf(event, events.slice(index + 1), now, inGroup) : undefined;
    if (call) {
      return call;
    }
    if (isMessageLike(event.type) && !editTarget(event) && parseMessage(event, homeserver)) {
      const entry = projectMessages(events.slice(index), homeserver, options)[0];
      if (entry && !entry.deleted) {
        return entry;
      }
    }
  }
  return undefined;
};

/**
 * The newest entry among `events` (oldest first) from someone other than
 * `reader`, rendered or not: the read marker must reach every event the
 * unread count would count, and that count never includes the reader's own.
 * An event of ours still being sent is passed over as well: the server does not
 * know its temporary id. When `events` may not reach the start of the room
 * (`partial`) and hold no such entry, the reader's own newest entry is the
 * marker: it still covers an unread message from someone else before them.
 */
const newestEntryId = (
  events: RawEvent[],
  reader: string,
  { withCalls = false, inGroup = false, now = Date.now(), partial = false }: EntryOptions & { partial?: boolean } = {}
): string | null => {
  let own: string | null = null;
  for (let index = events.length - 1; index >= 0; index--) {
    const event = events[index];
    if (event.pending) continue;
    if (isMessageLike(event.type) || (withCalls && callEntryOf(event, events.slice(index + 1), now, inGroup))) {
      if (event.sender !== reader) return event.eventId;
      own ??= event.eventId;
    }
  }
  return partial ? own : null;
};

export type { MediaRef, ParsedCall, ParsedMessage, ParsedReaction, RawEvent, RingingRing };
export {
  actorIdOf,
  byServerTime,
  callOf,
  EVENT_MESSAGE,
  EVENT_REACTION,
  EVENT_STICKER,
  endsRing,
  isMessageLike,
  isRing,
  lastMessageOf,
  newestEntryId,
  newestRingAt,
  projectMessages,
  ringingRingOf,
  ringingUntil,
  serverNameOf,
  voiceKeys,
};
