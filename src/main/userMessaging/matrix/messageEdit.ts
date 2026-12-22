import type { MsgType, RelationType } from 'matrix-js-sdk';
import type { RoomMessageTextEventContent } from 'matrix-js-sdk/lib/types';
import { draftOfMessage } from '@/crd/components/comment/mentionMarkup';
import type { MessageMentions } from '@/crd/components/common/MessageHtml';
import { actorIdOf } from './matrixEvents';

/** A sent message as the draft it is edited from: the people it mentions are mentions again, so saving keeps them. */
export const editDraftOf = (body: string, formattedBody: string | undefined, mentions: MessageMentions = {}): string =>
  draftOfMessage(
    body,
    formattedBody,
    userId => (userId in mentions ? actorIdOf(userId) : undefined),
    // A mention sent before mentions were HTML is a link to the profile of a person the message declares.
    (name, target) => {
      const [userId] =
        Object.entries(mentions).find(([, person]) => person && (person.href === target || person.name === name)) ?? [];
      return userId && actorIdOf(userId);
    }
  );

/**
 * The content of an edit that makes `eventId` read `newContent`. It names everyone it mentions in the new
 * content, and at the top level only the people it mentions for the first time: Matrix tells those, and
 * never tells anyone twice.
 */
export const editContentOf = <T extends RoomMessageTextEventContent>(
  eventId: string,
  newContent: T,
  alreadyMentioned: readonly string[] = []
) => {
  const newlyMentioned = newContent['m.mentions']?.user_ids?.filter(userId => !alreadyMentioned.includes(userId)) ?? [];
  return {
    msgtype: 'm.text' as MsgType.Text,
    body: `* ${newContent.body}`,
    'm.new_content': newContent,
    ...(newlyMentioned.length > 0 && { 'm.mentions': { user_ids: newlyMentioned } }),
    'm.relates_to': { rel_type: 'm.replace' as RelationType.Replace, event_id: eventId },
  };
};
