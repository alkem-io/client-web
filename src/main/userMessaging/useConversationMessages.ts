import { nonMemberActorIds, toConversationMessage } from './matrix/toConversationMessage';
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
    readUpToEventId,
    isLoading,
  } = useConversationTimeline(conversation?.roomId ?? null, conversation?.isGroup ?? false);
  const client = useMatrixClient();
  const members = conversation?.members ?? [];
  const otherProfiles = useActorProfiles(nonMemberActorIds(parsed, members));

  const loadMedia = client
    ? (id: string, signal: AbortSignal) => downloadNativeRoomMedia(client, id, signal)
    : undefined;
  const messages = parsed
    .map(message => {
      const mapped = toConversationMessage(message, {
        members,
        otherProfiles,
        attachmentBucketId: conversation?.attachmentBucketId,
      });
      return {
        ...mapped,
        attachments: mapped.attachments.map(attachment =>
          attachment.url ? attachment : { ...attachment, load: loadMedia }
        ),
      };
    })
    .sort((a, b) => a.timestamp - b.timestamp);

  return {
    messages: useAttachmentReadiness(messages, conversation?.roomId),
    replyTargets: new Map<string, string>(
      parsed.flatMap(message => (message.replyTo ? [[message.eventId, message.replyTo]] : []))
    ),
    readUpToEventId,
    roomId: conversation?.roomId ?? null,
    isLoading,
  };
};

import { useMatrixClient } from '@/core/matrix/activeClient';
import { downloadNativeRoomMedia } from './matrix/nativeRoomMedia';
