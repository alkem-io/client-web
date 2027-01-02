import { render, screen } from '@testing-library/react';
import { afterEach, assert, describe, expect, it, vi } from 'vitest';

// The board post is read from the cache (021 H19); the legacy TaskBoardData query is absent from the mock below.
const useCachedPost = vi.fn();
vi.mock('@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails', () => ({
  useCachedPost: (id: string) => useCachedPost(id),
}));
const upsertStageMock = vi.fn();
const deleteStageMock = vi.fn();
const reorderStagesMock = vi.fn();
const mutationHookOptions = vi.fn();

// The board's columns are its own stages: the native stage writes with the board post as owner.
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useSpaceUpsertStageMutation: (options: unknown) => {
    mutationHookOptions(options);
    return [upsertStageMock, {}] as const;
  },
  useSpaceDeleteStageMutation: (options: unknown) => {
    mutationHookOptions(options);
    return [deleteStageMock, {}] as const;
  },
  useSpaceReorderStagesMutation: (options: unknown) => {
    mutationHookOptions(options);
    return [reorderStagesMock, {}] as const;
  },
}));

const toastError = vi.fn();
vi.mock('sonner', () => ({ toast: { error: (...args: unknown[]) => toastError(...args) } }));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

// Capture the props the column-management dialog is mounted with so the wiring
// of the four column mutations can be asserted without a real dialog render.
let capturedColumnsProps: TaskBoardColumnsDialogProps | undefined;
vi.mock('@/crd/components/callout/task-board/TaskBoardColumnsDialog', () => ({
  TaskBoardColumnsDialog: (props: TaskBoardColumnsDialogProps) => {
    capturedColumnsProps = props;
    return props.open ? <div data-testid="columns-dialog" /> : null;
  },
}));

import type { TaskBoardColumnsDialogProps } from '@/crd/components/callout/task-board/TaskBoardColumnsDialog';
import { TaskBoardColumnsConnector } from './TaskBoardColumnsConnector';
import { TaskBoardManageColumnsButton } from './TaskBoardManageColumnsButton';

function boardPost(manageColumns = true) {
  return {
    id: 'callout-1',
    contentKind: 'task_board',
    can: { manageColumns },
    content: {
      __typename: 'TaskBoardContent',
      framingKind: 'text',
      framing: null,
      columns: [
        { id: 'done', name: 'Done', sortOrder: 1 },
        { id: 'backlog', name: 'Backlog', sortOrder: 0 },
      ],
      tasks: [],
    },
  };
}

afterEach(() => {
  useCachedPost.mockReset();
  upsertStageMock.mockReset();
  deleteStageMock.mockReset();
  reorderStagesMock.mockReset();
  capturedColumnsProps = undefined;
});

describe('TaskBoardColumnsConnector', () => {
  it("feeds the dialog the board's columns in their order and writes them as the board's stages", async () => {
    useCachedPost.mockReturnValue(boardPost());
    // the board's answer to a write carries its columns, so a column created in this Save sweep has its id at once
    upsertStageMock.mockResolvedValue({
      data: {
        upsertStage: {
          __typename: 'Post',
          content: {
            __typename: 'TaskBoardContent',
            framingKind: 'text',
            framing: null,
            columns: [
              { id: 'backlog', name: 'Backlog', sortOrder: 0 },
              { id: 'done', name: 'Shipped', sortOrder: 1 },
              { id: 'review', name: 'Review', sortOrder: 2 },
            ],
          },
        },
      },
    });
    render(<TaskBoardColumnsConnector calloutId="callout-1" open={true} onOpenChange={() => {}} />);

    expect(useCachedPost).toHaveBeenCalledWith('callout-1');
    expect(capturedColumnsProps?.columns).toEqual([{ name: 'Backlog' }, { name: 'Done' }]);

    assert(capturedColumnsProps, 'Expected the columns dialog to render');
    await capturedColumnsProps.onAddColumn('Review');
    expect(upsertStageMock).toHaveBeenLastCalledWith({ variables: { owner: 'callout-1', input: { name: 'Review' } } });

    await capturedColumnsProps.onRenameColumn('Done', 'Shipped');
    expect(upsertStageMock).toHaveBeenLastCalledWith({
      variables: { owner: 'callout-1', input: { id: 'done', name: 'Shipped' } },
    });

    await capturedColumnsProps.onReorderColumns(['Review', 'Shipped', 'Backlog']);
    expect(reorderStagesMock).toHaveBeenCalledWith({
      variables: { input: { parent: 'callout-1', ids: ['review', 'done', 'backlog'] } },
    });

    await capturedColumnsProps.onDeleteColumn('Backlog');
    expect(deleteStageMock).toHaveBeenCalledWith({ variables: { id: 'backlog' } });
  });

  it('passes the controlled open state through to the dialog', () => {
    useCachedPost.mockReturnValue(boardPost());
    const onOpenChange = vi.fn();
    render(<TaskBoardColumnsConnector calloutId="callout-1" open={false} onOpenChange={onOpenChange} />);
    expect(capturedColumnsProps?.open).toBe(false);
    expect(capturedColumnsProps?.onOpenChange).toBe(onOpenChange);
  });

  it('leaves a refused column change to the global error handler and rejects, so the dialog stays open', async () => {
    useCachedPost.mockReturnValue(boardPost());
    const refusal = new Error('refused');
    upsertStageMock.mockRejectedValueOnce(refusal);
    render(<TaskBoardColumnsConnector calloutId="callout-1" open={true} onOpenChange={() => {}} />);

    expect(mutationHookOptions).toHaveBeenCalled();
    for (const [options] of mutationHookOptions.mock.calls) {
      expect(options).toEqual({ refetchQueries: ['SpaceTree', 'PostDetail'], awaitRefetchQueries: true });
    }
    assert(capturedColumnsProps, 'Expected the columns dialog to render');
    await expect(capturedColumnsProps.onAddColumn('Review')).rejects.toBe(refusal);
    expect(toastError).not.toHaveBeenCalled();
  });
});

describe('TaskBoardManageColumnsButton', () => {
  it('is offered only when the board allows managing its columns', () => {
    useCachedPost.mockReturnValue(boardPost(false));
    const { rerender } = render(<TaskBoardManageColumnsButton calloutId="callout-1" />);
    expect(screen.queryByRole('button', { name: 'columns.manage' })).not.toBeInTheDocument();

    useCachedPost.mockReturnValue(boardPost(true));
    rerender(<TaskBoardManageColumnsButton calloutId="callout-1" />);
    expect(screen.getByRole('button', { name: 'columns.manage' })).toBeInTheDocument();
  });
});
