import { useApolloClient } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  SpaceTreeDocument,
  useSpaceDeleteStageMutation,
  useSpaceLayoutSettingsQuery,
  useSpaceMoveLayoutPostMutation,
  useSpaceReorderLayoutPostsMutation,
  useSpaceReorderStagesMutation,
  useSpaceSetCurrentStageMutation,
  useSpaceUpsertStageMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { SpaceTreeQuery, SpaceTreeQueryVariables } from '@/core/apollo/generated-v2/graphql-schema';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type {
  LayoutColumnId,
  LayoutPoolColumn,
  LayoutReorderTarget,
  LayoutSaveBarState,
  PhaseLayoutInput,
} from '@/crd/components/space/settings/SpaceSettingsLayoutView.types';
import { pageSpace } from '@/domain/space/context/spacePageShellMapper';
import {
  appendPage,
  orderedStages,
  spaceTreeVariables,
  treePosts,
  useSpacePageData,
  useSpaceTree,
} from '@/domain/space/hooks/useSpacePage';
import { errorMessage, type TabUnsavedChanges } from '@/main/crdPages/utils/tabUnsavedChanges';
import { mapSpaceToLayoutColumns } from './layoutMapper';

export type {
  LayoutPoolColumn,
  LayoutSaveBarState,
} from '@/crd/components/space/settings/SpaceSettingsLayoutView.types';

export type UseLayoutTabDataResult = {
  columns: LayoutPoolColumn[];
  hasStagePolicy: boolean;
  saveBar: LayoutSaveBarState;
  loading: boolean;
  error: Error | null;
  onReorder: (calloutId: string, target: LayoutReorderTarget) => void;
  onReorderColumns: (orderedColumnIds: LayoutColumnId[]) => void;
  onMoveToColumn: (calloutId: string, target: LayoutColumnId) => void;
  onSave: () => Promise<boolean>;
  onReset: () => void;
  isDirty: boolean;
  /** The buffer as seen by the unsaved-changes bar (spec 045 FR-025b). */
  unsaved: TabUnsavedChanges;
  /** Update both buffer AND snapshot for a column saved via the Edit Details dialog. */
  markColumnSaved: (columnId: LayoutColumnId, title: string, description: string) => void;
  /**
   * Update both buffer AND snapshot for a column saved via the Layout dialog.
   * Mirrors `markColumnSaved` but patches `column.layout` so the Layout dialog
   * is pre-filled with the just-saved values on the next open (FR-011).
   */
  markLayoutSaved: (columnId: LayoutColumnId, layout: PhaseLayoutInput) => void;
  /**
   * Update both buffer AND snapshot after a phase's default Callout template is set/cleared.
   * Mirrors `markLayoutSaved` (the seed guard blocks re-derivation from the refetched query),
   * so the Post Template modal's "Clear template" affordance reflects the new state without a
   * reload. `null` = the phase now has no default template.
   */
  markTemplateSaved: (
    columnId: LayoutColumnId,
    defaultCalloutTemplate: { id: string; displayName: string } | null
  ) => void;
  /**
   * Optimistic update for "Mark as active phase" — flips `isCurrentPhase` on
   * both buffer and snapshot so the kebab menu reflects the new state without
   * waiting for the server refetch.
   */
  markCurrentPhaseChanged: (columnId: LayoutColumnId) => void;
  /**
   * Toggle a phase's member-facing visibility (immediate-save, UI-only — never touches
   * content access). Optimistically flips `isHidden` on buffer + snapshot, then persists
   * via the settings-only mutation carrying only the `visible` flag so the change is shared
   * across all viewers without disturbing any other setting.
   */
  onToggleVisibility: (columnId: LayoutColumnId, nextHidden: boolean) => Promise<void>;
  changeActiveStage: (id: string) => Promise<void>;
  saveStageDetails: (id: string, title: string, description: string) => Promise<void>;
  saveStageSettings: (id: string, settings: Record<string, unknown>) => Promise<void>;
  subspaceSidebar: readonly string[];
  stages: ReadonlyArray<{ id: string; sortOrder: number }>;
  /**
   * Phase add/delete (immediate-save) — adds a new flow state at the end (or
   * after `afterStateId` if provided) and resets the rename buffer so the
   * snapshot reseeds from the refetched query.
   */
  onCreateState: (input: { displayName: string; description: string; afterStateId?: string }) => Promise<void>;
  onDeleteState: (stateId: string) => Promise<void>;
  /** Min/max state count from the innovation-flow settings; drives Add/Delete enablement. */
  minimumNumberOfStates: number;
  maximumNumberOfStates: number;
  /**
   * Total callouts currently attached to this collaboration, read from the
   * already-resolved InnovationFlowSettings query (the same query that seeds
   * the columns). Drives the destructive "replace all" confirmation in the
   * Replace-innovation-flow flow — must come from loaded data, never a
   * separate query that can still be 0 while the user confirms.
   */
  existingCalloutsCount: number;
  /** True while a structural mutation (create/delete state) is in flight. */
  isStructureMutating: boolean;
  /**
   * Discards the current local snapshot so the seed effect re-runs from the
   * next InnovationFlowSettings query result. Call this after an out-of-band
   * mutation (e.g. "Replace innovation flow") that the parent already
   * refetched — without it the buffer keeps showing the pre-mutation columns.
   */
  reseedFromServer: () => Promise<void>;
};

type Snapshot = {
  columns: LayoutPoolColumn[];
};

function toSnapshot(columns: LayoutPoolColumn[]): Snapshot {
  // Deep clone so the snapshot is immune to later local mutation.
  return {
    columns: columns.map(c => ({
      ...c,
      callouts: c.callouts.map(cb => ({ ...cb })),
    })),
  };
}

/**
 * FR-025b — 1 per post moved to another column, 1 per column whose post order changed
 * (judged on the posts it had before and still has, so a post moved in or out is not counted
 * twice), 1 if the column order changed.
 */
export function countLayoutChanges(snapshot: LayoutPoolColumn[], columns: LayoutPoolColumn[]): number {
  const priorColumnOf = new Map<string, string>();
  for (const col of snapshot) for (const callout of col.callouts) priorColumnOf.set(callout.id, col.id);

  let count = 0;
  for (const col of columns) {
    for (const callout of col.callouts) {
      const prior = priorColumnOf.get(callout.id);
      if (prior !== undefined && prior !== col.id) count++;
    }
    const priorCol = snapshot.find(p => p.id === col.id);
    if (!priorCol) continue;
    const currentIds = new Set(col.callouts.map(c => c.id));
    const priorIds = new Set(priorCol.callouts.map(c => c.id));
    const keptBefore = priorCol.callouts.map(c => c.id).filter(id => currentIds.has(id));
    const keptNow = col.callouts.map(c => c.id).filter(id => priorIds.has(id));
    if (keptBefore.some((id, i) => id !== keptNow[i])) count++;
  }

  const priorOrder = snapshot.map(c => c.id);
  if (priorOrder.length === columns.length && priorOrder.some((id, i) => id !== columns[i].id)) count++;
  return count;
}

function columnsEqual(a: LayoutPoolColumn[], b: LayoutPoolColumn[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const left = a[i];
    const right = b[i];
    if (left.id !== right.id) return false;
    if (left.title !== right.title) return false;
    if (left.description !== right.description) return false;
    if (left.callouts.length !== right.callouts.length) return false;
    for (let j = 0; j < left.callouts.length; j++) {
      if (left.callouts[j].id !== right.callouts[j].id) return false;
    }
  }
  return true;
}

export function useLayoutTabData(spaceId: string): UseLayoutTabDataResult {
  const client = useApolloClient();
  const { t } = useTranslation();
  const notify = useNotification();
  const space = pageSpace(useSpacePageData(spaceId, 'space')?.node, spaceId);
  const layout = useSpaceLayoutSettingsQuery({ variables: { space: spaceId }, skip: !spaceId });
  const { tree, error: treeError, loading: treeLoading } = useSpaceTree(spaceId);
  const settings = layout.data?.node;
  const layoutSettings = settings && 'stagePolicy' in settings ? settings : undefined;
  const policy = layoutSettings?.stagePolicy;
  const complete = !!tree && !tree.pageInfo.hasNextPage;
  const [columns, setColumns] = useState<LayoutPoolColumn[]>([]);
  const snapshotRef = useRef<Snapshot | null>(null);
  const [saveBar, setSaveBar] = useState<LayoutSaveBarState>({ kind: 'clean' });
  const [isStructureMutating, setIsStructureMutating] = useState(false);
  const [reseedToken, setReseedToken] = useState(0);
  const [upsertStage] = useSpaceUpsertStageMutation();
  const [deleteStage] = useSpaceDeleteStageMutation();
  const [reorderStages] = useSpaceReorderStagesMutation();
  const [setCurrentStage] = useSpaceSetCurrentStageMutation();
  const [movePost] = useSpaceMoveLayoutPostMutation();
  const [reorderPosts] = useSpaceReorderLayoutPostsMutation();

  // Save failures show in the unsaved-changes bar, with the server's reason.
  const serverErrorMessage = useServerErrorMessage();

  useEffect(() => {
    snapshotRef.current = null;
    setColumns([]);
  }, [spaceId]);

  useEffect(() => {
    if (snapshotRef.current || !space || !complete || !layoutSettings) return;
    const seeded = mapSpaceToLayoutColumns(space, layoutSettings, treePosts(tree));
    snapshotRef.current = toSnapshot(seeded);
    setColumns(seeded);
  }, [space, tree, complete, layoutSettings, reseedToken]);

  const reloadTree = async () => {
    const variables = spaceTreeVariables(spaceId);
    let result: SpaceTreeQuery['tree'];
    let after: string | undefined;
    do {
      const { data } = await client.query<SpaceTreeQuery, SpaceTreeQueryVariables>({
        query: SpaceTreeDocument,
        variables: { ...variables, after },
        fetchPolicy: 'no-cache',
      });
      if (!data.tree) throw new Error('Space posts are unavailable');
      result = appendPage(result, data.tree);
      const { endCursor, hasNextPage } = data.tree.pageInfo;
      if (hasNextPage && (!endCursor || endCursor === after)) throw new Error('Space tree cursor did not advance');
      after = hasNextPage ? (endCursor ?? undefined) : undefined;
    } while (after);
    client.writeQuery({ query: SpaceTreeDocument, variables, data: { tree: result } });
  };

  // Dirty flag — tracks whether the buffer differs from the snapshot.
  // Using state (not useMemo on a ref) so it updates when onSave/onReset clear it.
  const [isDirty, setIsDirty] = useState(false);

  // Recompute whenever columns change.
  useEffect(() => {
    const snap = snapshotRef.current;
    const dirty = snap ? !columnsEqual(snap.columns, columns) : false;
    setIsDirty(dirty);
    setSaveBar(prev => {
      if (prev.kind === 'saving' || prev.kind === 'saveError') return prev;
      return dirty ? { kind: 'dirty', canSave: true } : { kind: 'clean' };
    });
  }, [columns]);

  // ────────────────── Buffered actions ──────────────────

  const onReorder = (calloutId: string, target: LayoutReorderTarget) => {
    setColumns(prev => {
      const next = prev.map(c => ({ ...c, callouts: [...c.callouts] }));
      // Remove from wherever it is.
      let removed: LayoutPoolColumn['callouts'][number] | null = null;
      for (const col of next) {
        const idx = col.callouts.findIndex(c => c.id === calloutId);
        if (idx >= 0) {
          removed = col.callouts.splice(idx, 1)[0];
          break;
        }
      }
      if (!removed) return prev;
      const targetCol = next.find(c => c.id === target.columnId);
      if (!targetCol) return prev;
      const index = Math.max(0, Math.min(target.index, targetCol.callouts.length));
      targetCol.callouts.splice(index, 0, removed);
      return next;
    });
  };

  const onReorderColumns = (orderedColumnIds: LayoutColumnId[]) => {
    setColumns(prev => {
      // Build the new column list in the requested order. Any column not
      // present in `orderedColumnIds` (defensive — shouldn't happen for a
      // simple swap) is appended at the end in its current order.
      const byId = new Map(prev.map(c => [c.id, c] as const));
      const reordered: LayoutPoolColumn[] = [];
      for (const id of orderedColumnIds) {
        const found = byId.get(id);
        if (found) {
          reordered.push(found);
          byId.delete(id);
        }
      }
      // Preserve any unaccounted-for column at the end in its original order.
      for (const col of prev) {
        if (byId.has(col.id)) reordered.push(col);
      }
      return reordered;
    });
  };

  const onMoveToColumn = (calloutId: string, target: LayoutColumnId) => {
    setColumns(prev => {
      const targetCol = prev.find(c => c.id === target);
      if (!targetCol) return prev;
      const next = prev.map(c => ({ ...c, callouts: [...c.callouts] }));
      let removed: LayoutPoolColumn['callouts'][number] | null = null;
      for (const col of next) {
        const idx = col.callouts.findIndex(c => c.id === calloutId);
        if (idx >= 0) {
          removed = col.callouts.splice(idx, 1)[0];
          break;
        }
      }
      if (!removed) return prev;
      const mutTarget = next.find(c => c.id === target);
      if (!mutTarget) return prev;
      mutTarget.callouts.push(removed);
      return next;
    });
  };

  // ────────────────── Save / Reset ──────────────────

  const onReset = () => {
    const snap = snapshotRef.current;
    if (!snap) return;
    setColumns(snap.columns.map(c => ({ ...c, callouts: c.callouts.map(cb => ({ ...cb })) })));
    setIsDirty(false);
    setSaveBar({ kind: 'clean' });
  };

  const markCurrentPhaseChanged = (columnId: LayoutColumnId) => {
    const updateCol = (cols: LayoutPoolColumn[]) => cols.map(c => ({ ...c, isCurrentPhase: c.id === columnId }));
    setColumns(prev => updateCol(prev));
    if (snapshotRef.current) {
      snapshotRef.current = {
        ...snapshotRef.current,
        columns: updateCol(snapshotRef.current.columns),
      };
    }
  };

  const writeStage = async (
    id: string,
    patch: { name?: string; description?: string; settings?: Record<string, unknown> }
  ) => {
    const stage = space?.stages?.find(item => item.id === id);
    if (!stage) throw new Error('The stage is missing from the space');
    await upsertStage({
      variables: { owner: spaceId, input: { id, name: stage.name, description: stage.description, ...patch } },
    });
  };

  const saveStageDetails = (id: string, name: string, description: string) => writeStage(id, { name, description });
  const saveStageSettings = (id: string, settings: Record<string, unknown>) => writeStage(id, { settings });

  const onToggleVisibility = async (columnId: LayoutColumnId, nextHidden: boolean): Promise<void> => {
    try {
      await saveStageSettings(columnId, { visible: !nextHidden });
      const update = (items: LayoutPoolColumn[]) =>
        items.map(item => (item.id === columnId ? { ...item, isHidden: nextHidden } : item));
      setColumns(update);
      if (snapshotRef.current) snapshotRef.current = { columns: update(snapshotRef.current.columns) };
    } catch {
      notify(t('apollo.errors.network.generic'), 'error');
    }
  };

  const changeActiveStage = async (id: string) => {
    await setCurrentStage({ variables: { space: spaceId, stage: id } });
    markCurrentPhaseChanged(id);
  };

  /** Update both buffer and snapshot for a column saved directly via the Edit Details dialog. */
  const markColumnSaved = (columnId: LayoutColumnId, title: string, description: string) => {
    const updateCol = (cols: LayoutPoolColumn[]) =>
      cols.map(c => (c.id === columnId ? { ...c, title, description } : c));
    setColumns(prev => updateCol(prev));
    if (snapshotRef.current) {
      snapshotRef.current = {
        ...snapshotRef.current,
        columns: updateCol(snapshotRef.current.columns),
      };
    }
    setIsDirty(false);
  };

  /**
   * Update both buffer and snapshot for a column saved directly via the Layout dialog.
   * Mirrors `markColumnSaved` but patches `column.layout` so the Layout dialog is
   * pre-filled with the just-saved values on the next open (FR-011).
   * The Apollo refetch from `onSaveLayout` already updates the normalized cache, but
   * the seed guard (`snapshotRef.current !== null`) blocks the seed effect from
   * re-deriving the buffer from the fresh data — so we patch the buffer + snapshot
   * manually, keeping them in sync with the server response.
   */
  const markLayoutSaved = (columnId: LayoutColumnId, layout: PhaseLayoutInput) => {
    const updateCol = (cols: LayoutPoolColumn[]) => cols.map(c => (c.id === columnId ? { ...c, layout } : c));
    setColumns(prev => updateCol(prev));
    if (snapshotRef.current) {
      snapshotRef.current = {
        ...snapshotRef.current,
        columns: updateCol(snapshotRef.current.columns),
      };
    }
  };

  /**
   * Update both buffer and snapshot after a phase's default Callout template is set/cleared.
   * Mirrors `markLayoutSaved`; no `setIsDirty` — `defaultCalloutTemplate` isn't part of the
   * dirty comparison (`columnsEqual`), so this immediate-save action never flips the Save bar.
   */
  const markTemplateSaved = (
    columnId: LayoutColumnId,
    defaultCalloutTemplate: { id: string; displayName: string } | null
  ) => {
    const updateCol = (cols: LayoutPoolColumn[]) =>
      cols.map(c => (c.id === columnId ? { ...c, defaultCalloutTemplate } : c));
    setColumns(prev => updateCol(prev));
    if (snapshotRef.current) {
      snapshotRef.current = {
        ...snapshotRef.current,
        columns: updateCol(snapshotRef.current.columns),
      };
    }
  };

  const onSave = async (): Promise<boolean> => {
    const snap = snapshotRef.current;
    if (!snap) return true;
    setSaveBar({ kind: 'saving' });

    try {
      const priorOrder = snap.columns.map(column => column.id);
      const nextOrder = columns.map(column => column.id);
      if (priorOrder.some((id, index) => id !== nextOrder[index])) {
        await reorderStages({ variables: { input: { parent: spaceId, ids: nextOrder } } });
      }

      for (const column of columns) {
        const prior = snap.columns.find(item => item.id === column.id);
        if (prior && (prior.title !== column.title || prior.description !== column.description)) {
          await saveStageDetails(column.id, column.title, column.description);
        }
      }

      const priorStages = new Map(snap.columns.flatMap(column => column.callouts.map(post => [post.id, column.id])));
      let postsChanged = false;
      for (const column of columns) {
        for (const post of column.callouts) {
          if (priorStages.get(post.id) !== column.id) {
            await movePost({ variables: { id: post.id, stage: column.id } });
            postsChanged = true;
          }
        }
      }
      for (const column of columns) {
        const ids = column.callouts.map(post => post.id);
        const initial = snap.columns.find(item => item.id === column.id)?.callouts;
        if (ids.length && (ids.length !== initial?.length || ids.some((id, index) => id !== initial[index].id))) {
          await reorderPosts({ variables: { input: { parent: column.id, ids } } });
          postsChanged = true;
        }
      }

      if (postsChanged) await reloadTree();
      snapshotRef.current = toSnapshot(columns);
      setIsDirty(false);
      setSaveBar({ kind: 'clean' });
      return true;
    } catch (err) {
      setSaveBar({
        kind: 'saveError',
        message: serverErrorMessage(err, errorMessage(err)),
      });
      return false;
    }
  };

  // Structural actions reseed the buffer from the normalized mutation results.
  const resetSnapshotForReseed = () => {
    snapshotRef.current = null;
    setIsDirty(false);
    setSaveBar({ kind: 'clean' });
    setReseedToken(t => t + 1);
  };

  const onCreateState = async ({
    displayName,
    description,
    afterStateId,
  }: {
    displayName: string;
    description: string;
    afterStateId?: string;
  }): Promise<void> => {
    setIsStructureMutating(true);
    try {
      const priorIds = new Set(space?.stages?.map(stage => stage.id));
      const { data } = await upsertStage({
        variables: {
          owner: spaceId,
          withDefaultTemplate: true,
          input: { name: displayName, description, settings: { allow_new_posts: true } },
        },
      });
      const updated = data?.upsertStage;
      if (!updated || !('stages' in updated)) throw new Error('The server did not return the new stage');
      const stages = orderedStages(updated.stages);
      const created = stages.find(stage => !priorIds.has(stage.id));
      if (afterStateId && created) {
        const ids = stages.filter(stage => stage.id !== created.id).map(stage => stage.id);
        const target = ids.indexOf(afterStateId);
        if (target >= 0) {
          ids.splice(target + 1, 0, created.id);
          await reorderStages({ variables: { input: { parent: spaceId, ids } } });
        }
      }
      resetSnapshotForReseed();
    } finally {
      setIsStructureMutating(false);
    }
  };

  const onDeleteState = async (stateId: string): Promise<void> => {
    setIsStructureMutating(true);
    try {
      if (space?.currentStage?.id === stateId) {
        const stages = orderedStages(space.stages);
        const index = stages.findIndex(stage => stage.id === stateId);
        const next = stages[index + 1] ?? stages[index - 1];
        if (next) await changeActiveStage(next.id);
      }
      await deleteStage({ variables: { id: stateId } });
      await reloadTree();
      resetSnapshotForReseed();
    } finally {
      setIsStructureMutating(false);
    }
  };

  const spaceSettings = space?.settings as { subspace_sidebar?: string[] } | undefined;
  const error = layout.error ?? treeError ?? null;

  return {
    columns,
    hasStagePolicy: !!policy,
    saveBar,
    loading: Boolean(spaceId && !error && (!space || !complete || layout.loading || treeLoading)),
    error,
    onReorder,
    onReorderColumns,
    onMoveToColumn,
    onSave,
    onReset,
    isDirty,
    unsaved: {
      count: snapshotRef.current && isDirty ? countLayoutChanges(snapshotRef.current.columns, columns) : 0,
      canSave: true,
      saving: saveBar.kind === 'saving',
      error: saveBar.kind === 'saveError' ? saveBar.message : null,
      saveAll: onSave,
      reset: onReset,
    },
    markColumnSaved,
    markLayoutSaved,
    markTemplateSaved,
    markCurrentPhaseChanged,
    onToggleVisibility,
    changeActiveStage,
    saveStageDetails,
    saveStageSettings,
    subspaceSidebar: spaceSettings?.subspace_sidebar ?? [],
    stages: orderedStages(space?.stages),
    onCreateState,
    onDeleteState,
    minimumNumberOfStates: policy?.min ?? 0,
    maximumNumberOfStates: policy?.max ?? Number.POSITIVE_INFINITY,
    existingCalloutsCount: treePosts(tree).length,
    isStructureMutating,
    reseedFromServer: async () => {
      await Promise.all([reloadTree(), layout.refetch()]);
      resetSnapshotForReseed();
    },
  };
}
