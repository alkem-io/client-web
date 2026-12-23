import type { ActorType } from '@/core/apollo/generated/graphql-schema';
import type { MessageMentions } from '@/crd/components/common/MessageHtml';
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
  /** Profiles looked up for senders who are no longer members. */
  readonly otherProfiles: ReadonlyMap<string, SenderProfile>;
  /** Profiles looked up for the people the messages mention. */
  readonly mentionProfiles?: MentionProfiles;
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

type MentionProfiles = ReadonlyMap<string, Pick<SenderProfile, 'displayName' | 'url'>>;

/** Actor ids of the people the messages declare they mention. */
const mentionedActorIds = (messages: readonly ParsedMessage[]): string[] => [
  ...new Set(messages.flatMap(message => message.mentionedUserIds ?? []).map(actorIdOf)),
];

/** Each person a message declares it mentions, with the actor's current name and profile once looked up. */
const mentionsOf = (
  message: Pick<ParsedMessage, 'mentionedUserIds'> | undefined,
  profiles: MentionProfiles | undefined
): MessageMentions | undefined =>
  message?.mentionedUserIds &&
  Object.fromEntries(
    message.mentionedUserIds.map(userId => {
      const profile = profiles?.get(actorIdOf(userId));
      return [userId, profile && { name: profile.displayName, href: profile.url }];
    })
  );

const toConversationMessage = (message: ParsedMessage, context: MappingContext): ConversationMessage => ({
  id: message.eventId,
  txnId: message.txnId,
  isPending: message.pending,
  message: message.body,
  formattedBody: message.formattedBody,
  mentions: mentionsOf(message, context.mentionProfiles),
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
  editedAt: message.editedAt,
  deleted: message.deleted,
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

export type { MappingContext, SenderProfile };
export { mentionedActorIds, mentionsOf, nonMemberActorIds, toConversationMessage };
