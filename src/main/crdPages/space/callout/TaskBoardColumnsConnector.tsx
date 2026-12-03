import { useRef } from 'react';
import {
  useSpaceDeleteStageMutation,
  useSpaceReorderStagesMutation,
  useSpaceUpsertStageMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { PostBodyFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { TaskBoardColumnsDialog } from '@/crd/components/callout/task-board/TaskBoardColumnsDialog';
import { useCachedPost } from '@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails';

type TaskBoardContent = Extract<NonNullable<PostBodyFragment['content']>, { __typename: 'TaskBoardContent' }>;

type TaskBoardColumnsConnectorProps = {
  calloutId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Owns the column-management dialog for a Tasks board, mounted from the
 * callout's 3-dots settings menu (`CalloutSettingsConnector`) rather than the
 * board content. Reads the board's columns and runs the four column mutations.
 */
export function TaskBoardColumnsConnector({ calloutId, open, onOpenChange }: TaskBoardColumnsConnectorProps) {
  // 021 H19: the board's columns are its TaskBoardContent, already in the cache with its card; no request.
  const board = useCachedPost(calloutId);
  const content = board?.contentKind === 'task_board' ? (board.content as TaskBoardContent | null) : undefined;
  // The board's columns are its own stages (S23-TASK-BOARD-POST-KIND): the native stage writes with the board as owner,
  // each re-reading the page tree the board's card is cached from.
  const refresh = { refetchQueries: ['SpaceTree', 'PostDetail'], awaitRefetchQueries: true };
  const [upsertStage] = useSpaceUpsertStageMutation(refresh);
  const [deleteStage] = useSpaceDeleteStageMutation(refresh);
  const [reorderStages] = useSpaceReorderStagesMutation(refresh);

  const columns = [...(content?.columns ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const columnNames = columns.map(column => column.name);
  // The dialog's Save sweep runs creates and renames before the reorder within one render, so the ids of columns it
  // just wrote come from the writes' own answers, not the cached board this render read.
  const written = useRef(new Map<string, string>());
  const columnId = (name: string) => {
    const id = written.current.get(name) ?? columns.find(column => column.name === name)?.id;
    if (!id) throw new Error(`Task board column ${name} is not on the board`);
    return id;
  };
  const writeColumn = async (input: { id?: string; name: string }) => {
    const { data } = await upsertStage({ variables: { owner: calloutId, input } });
    const node = data?.upsertStage;
    const column =
      node?.__typename === 'Post' && node.content?.__typename === 'TaskBoardContent'
        ? node.content.columns.find(column => column.name === input.name)
        : undefined;
    if (column) written.current.set(input.name, column.id);
  };

  // A failed column mutation is reported by the global error handler, with the server's reason, and
  // rejects so the dialog's save sweep aborts and keeps itself open. Column edits run in their own
  // server transactions under a template-row lock, so the sweep must sequence creates/renames before
  // the reorder (a reorder naming a not-yet-committed column fails the server's permutation check).
  const runColumnMutation = async (mutate: () => Promise<unknown>): Promise<void> => {
    await mutate();
  };

  return (
    <TaskBoardColumnsDialog
      open={open}
      onOpenChange={onOpenChange}
      columns={columnNames.map(name => ({ name }))}
      onAddColumn={name => runColumnMutation(() => writeColumn({ name }))}
      onRenameColumn={(currentName, nextName) =>
        runColumnMutation(() => writeColumn({ id: columnId(currentName), name: nextName }))
      }
      onReorderColumns={orderedNames =>
        runColumnMutation(() =>
          reorderStages({ variables: { input: { parent: calloutId, ids: orderedNames.map(columnId) } } })
        )
      }
      onDeleteColumn={name => runColumnMutation(() => deleteStage({ variables: { id: columnId(name) } }))}
      // The dialog fires deletes only during its Save sweep (alongside
      // creates/renames/reorder), never on the trash click — so a delete's
      // refetch never reseeds and discards the admin's other queued edits.
    />
  );
}
