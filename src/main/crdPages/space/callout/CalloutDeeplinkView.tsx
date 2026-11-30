import { useEffect } from 'react';
import { isTaskBoardEnabled } from '@/crd/components/callout/task-board/taskBoard';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import { useCachedPost } from '@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails';
import type { MemoSigningRestoreIntent } from '@/main/ui/layout/MemoSigningReturnContext';
import { CalloutDetailDialogConnector } from './CalloutDetailDialogConnector';

type CalloutDeeplinkViewProps = {
  callout: CalloutDetailsModelExtended;
  /** Deep-linked contribution (post) id, if the URL points at a specific one. */
  contributionId?: string;
  /** Deep-linked underlying post id, for post contributions. */
  postId?: string;
  memoSigningRestore?: MemoSigningRestoreIntent;
  memoSigningRouteAttemptId?: string;
  onMemoSigningRouteSettled?: (attemptId: string) => void;
  onMemoSigningRestoreConsumed?: (attemptId: string, focusTarget?: HTMLElement) => void;
  /** Closes the whole deep-linked view (navigate back to the parent page). */
  onClose: () => void;
};

/**
 * Shared presentation for a deep-linked callout: every callout opens the same
 * detail dialog (title, description, framing content, then its responses).
 *
 * - Tasks board → the board takes the place of the responses, as it does in the
 *   feed. A deep-linked task additionally opens as a focused post dialog on top
 *   (closing it reveals the callout). The board-only view opens from the dialog.
 * - Any other callout → the post-with-responses detail dialog.
 *
 * Board-ness is the cached post's content kind (021 H19), so no detection request is sent.
 */
export function CalloutDeeplinkView({
  callout,
  contributionId,
  postId,
  memoSigningRestore,
  memoSigningRouteAttemptId,
  onMemoSigningRouteSettled,
  onMemoSigningRestoreConsumed,
  onClose,
}: CalloutDeeplinkViewProps) {
  // A Tasks board is the post of content kind task_board (021 H19); the post is already in the cache.
  const contentKind = useCachedPost(callout.id)?.contentKind;
  const isBoard = isTaskBoardEnabled() && contentKind === 'task_board';

  useEffect(() => {
    if (isBoard && memoSigningRestore) {
      onMemoSigningRestoreConsumed?.(memoSigningRestore.attemptId);
    }
  }, [isBoard, memoSigningRestore, onMemoSigningRestoreConsumed]);

  useEffect(() => {
    if (!memoSigningRouteAttemptId) return;
    onMemoSigningRouteSettled?.(memoSigningRouteAttemptId);
  }, [memoSigningRouteAttemptId, onMemoSigningRouteSettled]);

  return (
    <CalloutDetailDialogConnector
      open={true}
      onOpenChange={open => {
        if (!open) onClose();
      }}
      callout={callout}
      initialContributionId={contributionId}
      initialPostId={postId}
      taskBoard={isBoard}
      memoSigningRestore={isBoard ? undefined : memoSigningRestore}
      onMemoSigningRestoreConsumed={isBoard ? undefined : onMemoSigningRestoreConsumed}
    />
  );
}
