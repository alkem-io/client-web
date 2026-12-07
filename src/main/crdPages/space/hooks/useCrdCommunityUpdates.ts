import type { CommunityUpdate, UpdateAuthor } from '@/crd/components/space/CommunityUpdatesDialog';
import { getInitials } from '@/crd/lib/getInitials';
import { useSpaceNavigation } from '@/domain/space/hooks/useSpacePage';
import { actorIdOf } from '@/main/userMessaging/matrix/matrixEvents';
import { useActorProfiles } from '@/main/userMessaging/matrix/useActorProfiles';
import { useNativeRoomTimeline } from '@/main/userMessaging/matrix/useNativeRoomTimeline';

type SpaceUpdate = CommunityUpdate & { author?: UpdateAuthor & { id: string } };

/** Updates on the sidebar and in settings share the same Matrix room history. */
export function useCrdCommunityUpdates(
  spaceId: string | undefined,
  skip?: boolean,
  fullHistory = false,
  stageNavigation?: Parameters<typeof useSpaceNavigation>[1]
) {
  const { tree, loading, notServed } = useSpaceNavigation(skip ? undefined : spaceId, stageNavigation);
  const room = tree?.edges.find(({ node }) => 'messageCount' in node && node.kind === 'UPDATES')?.node;
  const roomId = skip ? undefined : room?.id;
  const history = useNativeRoomTimeline(roomId, !fullHistory);
  const authors = useActorProfiles([...new Set(history.messages.map(message => actorIdOf(message.sender)))], true);
  if (history.error) throw history.error;

  const updates: SpaceUpdate[] = [...history.messages]
    .sort((a, b) => b.timestamp - a.timestamp)
    .map(message => {
      const id = actorIdOf(message.sender);
      const author = authors.get(id);
      return {
        id: message.eventId,
        body: message.body,
        date: new Date(message.timestamp),
        author: author && {
          id,
          name: author.displayName,
          initials: getInitials(author.displayName) || '??',
          avatarUrl: author.avatarUri,
          href: author.url,
        },
      };
    });

  return {
    roomId,
    updates,
    acceptSentEvent: history.acceptSentEvent,
    latest: updates[0],
    total: room && 'messageCount' in room ? Math.max(room.messageCount, updates.length) : 0,
    loading: loading || history.loading,
    unavailable: !skip && !!spaceId && (notServed || (!loading && !roomId)),
  };
}
