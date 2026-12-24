import { ApolloError } from '@apollo/client';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  useSpaceMoveLayoutPostMutation,
  useSpaceReorderLayoutPostsMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { PostBodyFragment, ResponseCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { sortBySortOrder } from '@/core/utils/sortBySortOrder';
import { TaskBoardView } from '@/crd/components/callout/task-board/TaskBoardView';
import { cn } from '@/crd/lib/utils';
import { useCachedPost } from '@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails';
import useCalloutCollaborationPermissions from '@/domain/collaboration/calloutContributions/useCalloutContributions/useCalloutCollaborationPermissions';
import { mapPostToCallout } from '../dataMappers/calloutDataMapper';
import { PostContributionAddConnector } from './PostContributionAddConnector';

type TaskBoardConnectorProps = {
  calloutId: string;
  /** Fill the container height — set when rendered inside the board dialog. */
  fill?: boolean;
  /** Rendered when the post is not a task board. */
  fallback: ReactNode;
  onOpenTask?: (contributionId: string) => void;
};

type TaskBoardContent = Extract<NonNullable<PostBodyFragment['content']>, { __typename: 'TaskBoardContent' }>;

/**
 * 021 FR-009 / H19: the board is the post of content kind `task_board`; its columns and its complete task list
 * arrive in its own content, in the feed window of its card (or the post URL's load), so the board sends nothing.
 */
export function TaskBoardConnector({ calloutId, fill, fallback, onOpenTask }: TaskBoardConnectorProps) {
  const board = useCachedPost(calloutId);
  const content = board?.contentKind === 'task_board' ? (board.content as TaskBoardContent | null) : undefined;
  if (!board || !content) {
    return <>{fallback}</>;
  }
  return <TaskBoardBody board={board} content={content} fill={fill} onOpenTask={onOpenTask} />;
}

const taskCard = (task: ResponseCardFragment) => ({
  id: task.id,
  title: task.about.displayName ?? '',
  description: task.about.description || undefined,
  tags: task.tags,
  commentCount: task.room?.messageCount,
});

function TaskBoardBody({
  board,
  content,
  fill,
  onOpenTask,
}: {
  board: PostBodyFragment;
  content: TaskBoardContent;
  fill?: boolean;
  onOpenTask?: (contributionId: string) => void;
}) {
  const { t } = useTranslation('crd-taskBoard');
  // A failed move or reorder reports one message with the server's reason, as upstream's global error link shows it
  // (#10654; the native client has no global error link). No optimistic response is sent, so the board shows the
  // server's order once the reorder's refetch settles.
  const handleError = useApolloErrorHandler();
  // A failure that carries no Apollo error gets the generic message.
  const { t: tCore } = useTranslation();
  const reportMoveFailure = (error: unknown) => {
    if (error instanceof ApolloError) handleError(error);
    else toast.error(tCore('apollo.errors.generic'));
  };
  // A task is a post in its board's columns (stages): a move is movePost to the column, an order is the board's
  // reorderPosts (the MOVE_TASK gate); the page's space tree is read again for the server's sort orders.
  const [moveTask] = useSpaceMoveLayoutPostMutation();
  const [reorderTasks] = useSpaceReorderLayoutPostsMutation({
    refetchQueries: ['SpaceTree', 'PostDetail', 'SpaceStageFeed'],
  });
  // Creation dialog state: closed when undefined. When open, `column` is the
  // per-column add's pre-targeted column. Using an explicit open flag keeps an
  // add with no column distinct from the closed state.
  const [addState, setAddState] = useState<{ column?: string } | undefined>();

  const canMove = board.can.moveTask;
  const callout = mapPostToCallout(board, []);
  const { contributionDefaults, settings } = callout;
  const { canCreateContribution } = useCalloutCollaborationPermissions({ callout });
  const canAdd = canCreateContribution && settings.contribution.allowedTypes.length > 0;
  const tasks = [...content.tasks].sort(sortBySortOrder);
  const columns = [...content.columns]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(column => {
      const cards = tasks.filter(task => task.stage?.id === column.id).map(taskCard);
      return { name: column.name, count: cards.length, cards };
    });

  // Persist a card order (every contribution id, in the board's new top-to-bottom
  // order). The mutation sends no optimistic response; the board re-renders by
  // sortOrder when the SpaceTree and PostDetail refetch completes. Shared by a
  // within-column reorder and the position half of a cross-column move.
  const persistOrder = (orderedCardIds: string[]) => {
    if (orderedCardIds.length === 0) return;
    reorderTasks({ variables: { input: { parent: board.id, ids: orderedCardIds } } }).catch(reportMoveFailure);
  };

  const handleMoveTask = (contributionId: string, toColumn: string, orderedCardIds: string[]) => {
    const column = content.columns.find(item => item.name === toColumn);
    if (!column) return;
    // Persist the dropped position only after the column move has settled, so the reorder is the last write and the
    // card stays exactly where it was dropped.
    void moveTask({ variables: { id: contributionId, stage: column.id } })
      .then(() => persistOrder(orderedCardIds))
      .catch(reportMoveFailure);
  };

  return (
    <div className={cn(fill && 'flex flex-col h-full min-h-0')}>
      <TaskBoardView
        columns={columns}
        fill={fill}
        canAdd={canAdd}
        canMove={canMove}
        addLabel={t('addTask')}
        emptyLabel={t('emptyColumn')}
        onAddTask={canAdd ? column => setAddState({ column }) : undefined}
        onOpenTask={onOpenTask}
        onMoveTask={handleMoveTask}
        onReorder={canMove ? persistOrder : undefined}
      />
      {addState !== undefined && (
        // Reuse the existing post creation dialog, pre-targeted at the picked
        // column. The refetch of TaskBoardData (inside the dialog) surfaces the
        // new card under its column with updated counts.
        <PostContributionAddConnector
          calloutId={board.id}
          taskColumn={addState.column}
          isTaskBoard={true}
          // Seed a new task from the board's contribution defaults (the "default
          // task template" set at creation) — title + description — instead of the
          // generic "New Post" fallback. Mirrors the non-board add flow in
          // CalloutDetailDialogConnector.
          defaultDisplayName={contributionDefaults?.defaultDisplayName ?? undefined}
          defaultDescription={contributionDefaults?.postDescription ?? undefined}
          inlineTrigger={true}
          // The board is a Radix dialog (z-50, fullscreen via the DOM Fullscreen
          // API — not a z-[100] portal), so the creation dialog only needs to sit
          // just above it. z-[60] keeps it above the board (and the feed) while
          // staying BELOW the markdown editor's own toolbar dialogs (image / link /
          // embed, z-[70]) — otherwise the image-upload dialog opens behind the
          // create dialog and appears to do nothing.
          overlayClassName="z-[60]"
          contentClassName="z-[60]"
          open={true}
          onOpenChange={open => {
            if (!open) setAddState(undefined);
          }}
        />
      )}
    </div>
  );
}
