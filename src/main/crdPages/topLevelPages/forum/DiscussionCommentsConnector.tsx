import { useTranslation } from 'react-i18next';
import { postCommentRoom } from '@/main/crdPages/space/dataMappers/commentDataMapper';
import { useCrdRoomComments } from '@/main/crdPages/space/hooks/useCrdRoomComments';
import { useMessageContributor } from '@/main/crdPages/topLevelPages/common/useSendMessageHandler';

type DiscussionCommentsConnectorProps = {
  /** The discussion post's comment verdict and its comments room, as resolve(url) returns them. */
  discussion: Parameters<typeof postCommentRoom>[0];
};

// The discussion's comments are its post's comments room on Matrix, through the shared hook the space posts use
// (CalloutCommentsConnector): history, comment, reply and reactions.
export function DiscussionCommentsConnector({ discussion }: DiscussionCommentsConnectorProps) {
  const room = postCommentRoom(discussion);
  return room ? <DiscussionComments roomId={room.id} room={room} /> : <DiscussionCommentsUnavailable />;
}

function DiscussionComments({ roomId, room }: { roomId: string; room: ReturnType<typeof postCommentRoom> }) {
  // Upstream's sender hover card offers Message (#10570 contactability).
  const onMessageContributor = useMessageContributor();
  const { thread, commentInput } = useCrdRoomComments({ roomId, room, onMessageContributor });
  return (
    <div className="space-y-4">
      {thread}
      {commentInput}
    </div>
  );
}

// A discussion whose post carries no comments room shows that its comments are unavailable, never an empty thread.
function DiscussionCommentsUnavailable() {
  const { t } = useTranslation('crd-space');
  return <output className="block text-body text-muted-foreground">{t('comments.unavailable')}</output>;
}
