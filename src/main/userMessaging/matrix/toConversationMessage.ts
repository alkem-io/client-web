import type { ActorType } from '@/core/apollo/generated/graphql-schema';
import { mentionOf } from '@/crd/components/comment/mentionMarkup';
import {
  type ConversationMember,
  type ConversationMessage,
  type MessageSender,
  mapMessageAttachments,
} from '../models';
import { actorIdOf, type ParsedMessage } from './matrixEvents';

type SenderProfile = {
  readonly displayName: string;
  readonly avatarUri?: string;
  readonly url?: string;
  /** The actor's kind, from the actor directory (a Matrix member carries none). */
  readonly kind?: ActorType;
  /** ActorCan.message, when the lookup asked for it. */
  readonly canMessage?: boolean;
};

type MappingContext = {
  readonly members: readonly ConversationMember[];
  /** Profiles looked up for senders who are no longer members, and for the people a message mentions. */
  readonly otherProfiles: ReadonlyMap<string, SenderProfile>;
  readonly attachmentBucketId?: string | null;
};

const senderOf = (matrixUserId: string, context: MappingContext): MessageSender => {
  const actorId = actorIdOf(matrixUserId);
  const member = context.members.find(candidate => candidate.id === actorId);
  if (member) {
    const { displayName, avatarUri, presence, statusMessage } = member;
    return { id: actorId, displayName, avatarUri, presence, statusMessage };
  }
  // A former member's presence and status message are not tracked.
  const profile = context.otherProfiles.get(actorId);
  return { id: actorId, displayName: profile?.displayName ?? '', avatarUri: profile?.avatarUri, presence: 'unknown' };
};

const WORD_CHARACTER = /[\p{L}\p{N}]/u;

/** Where `label` stands in `body` as whole words, at or after `from`. */
const indexOfLabel = (body: string, label: string, from: number): number => {
  for (let at = body.indexOf(label, from); at >= 0; at = body.indexOf(label, at + 1)) {
    const before = body.charAt(at - 1);
    const after = body.charAt(at + label.length);
    if (!WORD_CHARACTER.test(before) && !WORD_CHARACTER.test(after)) return at;
  }
  return -1;
};

/**
 * The body with each mention another Matrix client made written as Alkemio
 * writes its own: `[@Name](profile link)`, the name and the link being the ones
 * Alkemio holds for that person. A mention of someone Alkemio cannot name, or
 * whose text is not in the body, stays the plain text it was.
 */
const bodyWithMentions = (message: ParsedMessage, context: MappingContext): string => {
  const { body, mentions = [] } = message;
  const parts: string[] = [];
  let cursor = 0;
  for (const { userId, label } of mentions) {
    const at = indexOfLabel(body, label, cursor);
    if (at < 0) continue;
    const profile = context.otherProfiles.get(actorIdOf(userId));
    if (profile?.url) {
      // Some clients write the `@` themselves; the mention brings its own.
      parts.push(body.slice(cursor, body[at - 1] === '@' ? at - 1 : at), mentionOf(profile.displayName, profile.url));
    } else {
      parts.push(body.slice(cursor, at + label.length));
    }
    cursor = at + label.length;
  }
  return cursor === 0 ? body : parts.join('') + body.slice(cursor);
};

const toConversationMessage = (message: ParsedMessage, context: MappingContext): ConversationMessage => ({
  id: message.eventId,
  message: bodyWithMentions(message, context),
  timestamp: message.timestamp,
  sender: senderOf(message.sender, context),
  reactions: message.reactions.map(reaction => {
    const sender = senderOf(reaction.sender, context);
    return {
      id: reaction.eventId,
      emoji: reaction.emoji,
      timestamp: reaction.timestamp,
      sender: { id: sender.id, profile: { displayName: sender.displayName } },
    };
  }),
  attachments: mapMessageAttachments(message.media ? [message.media] : [], context.attachmentBucketId),
  call: message.call,
  replyTo: message.replyToEventId ? { eventId: message.replyToEventId } : undefined,
});

/** Actor ids of senders (and reactors) who are not current members. */
const nonMemberActorIds = (messages: readonly ParsedMessage[], members: readonly ConversationMember[]): string[] => {
  const memberIds = new Set(members.map(member => member.id));
  const ids = new Set<string>();
  for (const message of messages) {
    for (const userId of [message.sender, ...message.reactions.map(reaction => reaction.sender)]) {
      const actorId = actorIdOf(userId);
      if (!memberIds.has(actorId)) {
        ids.add(actorId);
      }
    }
  }
  return [...ids];
};

/** Actor ids of the people the messages mention outside their body; their profile link is looked up. */
const mentionedActorIds = (messages: readonly ParsedMessage[]): string[] => [
  ...new Set(messages.flatMap(message => (message.mentions ?? []).map(mention => actorIdOf(mention.userId)))),
];

export type { MappingContext, SenderProfile };
export { mentionedActorIds, nonMemberActorIds, toConversationMessage };
