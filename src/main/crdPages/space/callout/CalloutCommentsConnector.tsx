import type { ReactNode } from 'react';
import type { ContributorPreviewData } from '@/crd/components/contributor/ContributorHoverCard';
import type { CommentsWithMessagesModel } from '@/domain/communication/room/models/CommentsWithMessagesModel';
import { useCrdRoomComments } from '../hooks/useCrdRoomComments';

type CalloutCommentsConnectorProps = {
  roomId: string;
  roomData?: CommentsWithMessagesModel;
  open: boolean;
  /** z-index escape hatches forwarded to the comment delete-confirmation dialog,
   *  so it stacks above an elevated host (e.g. the focused-task dialog on a board). */
  confirmOverlayClassName?: string;
  confirmContentClassName?: string;
  /** Forwarded to `useCrdRoomComments`; see there for why only non-modal hosts pass it. */
  onMessageContributor?: (contributor: ContributorPreviewData) => void;
  /** Forwarded to `useCrdRoomComments`; a dialog host passes it to ask before closing over typed text. */
  onUnsavedTextChange?: (hasUnsavedText: boolean) => void;
  children?: (slots: {
    thread: ReactNode;
    commentInput: ReactNode | null;
    commentCount: number | undefined;
  }) => ReactNode;
};

/** Inline and dialog comment surfaces share the same open-room lifetime. */
export function CalloutCommentsConnector({
  roomId,
  roomData,
  open,
  confirmOverlayClassName,
  confirmContentClassName,
  onMessageContributor,
  onUnsavedTextChange,
  children,
}: CalloutCommentsConnectorProps) {
  const { thread, commentInput, commentCount } = useCrdRoomComments({
    roomId,
    room: roomData,
    open,
    confirmOverlayClassName,
    confirmContentClassName,
    onMessageContributor,
    onUnsavedTextChange,
  });

  if (children) {
    return <div>{children({ thread, commentInput, commentCount })}</div>;
  }

  return (
    <div className="space-y-4">
      {thread}
      {commentInput}
    </div>
  );
}
