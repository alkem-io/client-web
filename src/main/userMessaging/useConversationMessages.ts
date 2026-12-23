import { actorIdOf, byServerTime } from './matrix/matrixEvents';
import { mentionedActorIds, nonMemberActorIds, toConversationMessage } from './matrix/toConversationMessage';
import { useActorProfiles } from './matrix/useActorProfiles';
import { useConversationTimeline } from './matrix/useConversationTimeline';
import type { ConversationMember } from './models';
import { useAttachmentReadiness } from './useAttachmentReadiness';

export type { ConversationMessage } from './models';

type ConversationRef = {
  readonly id: string;
  readonly roomId: string;
  readonly isGroup: boolean;
  readonly attachmentBucketId?: string | null;
  readonly members: readonly ConversationMember[];
};

/** The open conversation's messages, read from the browser's Matrix sync. */
export const useConversationMessages = (conversation: ConversationRef | null) => {
  const {
    messages: parsed,
    replyPreviews,
    readUpToEventId,
    seenBy,
    isLoading,
    hasOlder,
    canSeekOlder,
    isLoadingOlder,
    loadOlder,
  } = useConversationTimeline(conversation?.roomId ?? null, conversation?.isGroup ?? false);
  const client = useMatrixClient();
  const members = conversation?.members ?? [];
  const otherProfiles = useActorProfiles(nonMemberActorIds(parsed, members));
  // A mention shows the person's current name and links to their profile.
  const mentionProfiles = useActorProfiles(mentionedActorIds(parsed), true);

  const loadMedia = client
    ? (id: string, signal: AbortSignal, rendition?: 'screen') => downloadNativeRoomMedia(client, id, signal, rendition)
    : undefined;
  // The live timeline keeps a message just sent where it was sent, before an older one that synced after it.
  const messages = [...parsed].sort(byServerTime).map(message => {
    const mapped = toConversationMessage(message, {
      members,
      otherProfiles,
      mentionProfiles,
      attachmentBucketId: conversation?.attachmentBucketId,
    });
    return {
      ...mapped,
      attachments: mapped.attachments.map(attachment =>
        attachment.url && !attachment.mimeType?.startsWith('image/') ? attachment : { ...attachment, load: loadMedia }
      ),
    };
  });
  const readerIds = new Set(seenBy?.readerIds.map(actorIdOf));
  const readerNames = members.filter(member => readerIds.has(member.id)).map(member => member.displayName);

  return {
    messages: useAttachmentReadiness(messages, conversation?.roomId),
    replyPreviews,
    readUpToEventId,
    /** The newest own message another current member has read, with the names of those who read it. */
    seenBy: seenBy && readerNames.length > 0 ? { messageId: seenBy.messageId, readerNames } : undefined,
    roomId: conversation?.roomId ?? null,
    isLoading,
    hasOlder,
    canSeekOlder,
    isLoadingOlder,
    loadOlder,
  };
};

import { useMatrixClient } from '@/core/matrix/activeClient';
import { downloadNativeRoomMedia } from './matrix/nativeRoomMedia';
