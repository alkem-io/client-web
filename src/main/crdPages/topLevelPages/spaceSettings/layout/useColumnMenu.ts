import { isEqual } from 'lodash-es';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type {
  ColumnMenuActions,
  LayoutColumnId,
  PhaseLayoutInput,
} from '@/crd/components/space/settings/SpaceSettingsLayoutView.types';
import { nativeSidebarValues } from '@/main/crdPages/space/layout/sidebarWidgetPlan';

export type UseColumnMenuOptions = {
  changeActiveStage: (id: string) => Promise<void>;
  saveStageDetails: (id: string, title: string, description: string) => Promise<void>;
  saveStageSettings: (id: string, settings: Record<string, unknown>) => Promise<void>;
  onSetAsDefaultCalloutTemplate: (id: string, templateId: string | null) => Promise<void>;
  onOpenDefaultCalloutTemplatePicker: (columnId: LayoutColumnId) => void;
  /** Called after a successful save to update the local buffer/snapshot. */
  onColumnSaved?: (columnId: LayoutColumnId, title: string, description: string) => void;
  /**
   * Called after a successful layout save so the caller can patch the buffer + snapshot
   * with the just-saved values (FR-011: pre-fill the Layout dialog on the next open).
   * Mirrors `onColumnSaved` for the layout fields.
   */
  onLayoutSaved?: (columnId: LayoutColumnId, layout: PhaseLayoutInput) => void;
  /**
   * Tab/phase-delete handler from the layout data hook. Provided at every level now, including L0.
   * Passed through to `ColumnMenuActions.onDeletePhase` when defined and the removal would not
   * violate the flow's min-states limit. The positional protection of the four built-in L0 tabs is
   * enforced upstream by each column's `isDeletable` flag (the menu hides Delete for protected
   * columns), so this hook needs no level/position knowledge.
   */
  onDeleteState?: (stateId: string) => Promise<void>;
  /** Current column count and min-states, used to compute whether delete is allowed. */
  columnCount?: number;
  minimumNumberOfStates?: number;
  /**
   * Visibility toggle from the layout data hook (immediate-save, UI-only). Passed straight
   * through to `ColumnMenuActions.onToggleVisibility`. The data hook owns the optimistic
   * snapshot update + the persist mutation; this hook only forwards it. The CRD column menu
   * still gates the entry on the column carrying a known `isHidden` (capability present).
   */
  onToggleVisibility?: (columnId: LayoutColumnId, nextHidden: boolean) => Promise<void>;
  /**
   * Whether the per-phase layout save writes the `sidebar` key. True for top-level Spaces
   * (one sidebar per tab). False for subspaces: their sidebar lists are bound to position
   * and written only by Customize Sidebar, so the per-phase save omits the key — the server
   * then keeps the stored list, and a stale buffer can never be written back after a reorder.
   */
  includeSidebar: boolean;
};

export function useColumnMenu({
  changeActiveStage,
  saveStageDetails,
  saveStageSettings,
  onSetAsDefaultCalloutTemplate,
  onOpenDefaultCalloutTemplatePicker,
  onColumnSaved,
  onLayoutSaved,
  onDeleteState,
  columnCount,
  minimumNumberOfStates,
  onToggleVisibility,
  includeSidebar,
}: UseColumnMenuOptions): ColumnMenuActions {
  const { t } = useTranslation();
  const notify = useNotification();
  const onChangeActivePhase = (columnId: LayoutColumnId) => {
    void changeActiveStage(columnId).catch(() => notify(t('apollo.errors.network.generic'), 'error'));
  };

  const onSaveColumnDetails = async (columnId: LayoutColumnId, title: string, description: string) => {
    await saveStageDetails(columnId, title, description);
    onColumnSaved?.(columnId, title, description);
  };

  // Latest values are kept in refs so the click handler re-checks the guard
  // at click time (the rendered `columnCount` lags the query refetch by one
  // commit, so two rapid kebab clicks at `min + 1` would otherwise queue two
  // deletions before the refetch lands).
  const columnCountRef = useRef(columnCount);
  columnCountRef.current = columnCount;
  const minStatesRef = useRef(minimumNumberOfStates);
  minStatesRef.current = minimumNumberOfStates;
  const isDeletingRef = useRef(false);

  const canDelete =
    !!onDeleteState &&
    typeof columnCount === 'number' &&
    typeof minimumNumberOfStates === 'number' &&
    columnCount > minimumNumberOfStates;

  const onDeletePhase =
    canDelete && onDeleteState
      ? async (columnId: LayoutColumnId) => {
          if (isDeletingRef.current) return;
          const latestCount = columnCountRef.current;
          const latestMin = minStatesRef.current;
          if (typeof latestCount !== 'number' || typeof latestMin !== 'number' || latestCount <= latestMin) {
            return;
          }
          isDeletingRef.current = true;
          try {
            await onDeleteState(columnId);
          } finally {
            isDeletingRef.current = false;
          }
        }
      : undefined;

  const attemptedSettings = useRef(new WeakMap<PhaseLayoutInput, Set<string>>());
  const onSaveLayout: ColumnMenuActions['onSaveLayout'] = async (columnId, layout, layoutAtOpen) => {
    const settings: Record<string, unknown> = {};
    const attempted = attemptedSettings.current.get(layoutAtOpen);
    if (
      attempted?.has('description_display_mode') ||
      layout.descriptionCollapsed !== layoutAtOpen.descriptionCollapsed
    ) {
      settings.description_display_mode = layout.descriptionCollapsed ? 'collapsed' : 'expanded';
    }
    if (attempted?.has('show_publish_details') || layout.showPublishDetails !== layoutAtOpen.showPublishDetails) {
      settings.show_publish_details = layout.showPublishDetails;
    }
    if (includeSidebar) {
      const sidebar = nativeSidebarValues(layout.sidebar, layout.sidebarUnknown);
      const previous = nativeSidebarValues(layoutAtOpen.sidebar, layoutAtOpen.sidebarUnknown);
      if (attempted?.has('sidebar') || !isEqual(sidebar, previous)) settings.sidebar = sidebar;
    }
    if (Object.keys(settings).length === 0) return;
    // A lost response may follow a committed write. Resend the attempted fields on a retry.
    attemptedSettings.current.set(layoutAtOpen, new Set(Object.keys(settings)));
    await saveStageSettings(columnId, settings);
    attemptedSettings.current.delete(layoutAtOpen);
    onLayoutSaved?.(columnId, layout);
  };

  return {
    onChangeActivePhase,
    onSetAsDefaultCalloutTemplate,
    onOpenDefaultCalloutTemplatePicker,
    onSaveColumnDetails,
    onSaveLayout,
    onDeletePhase,
    onToggleVisibility,
  };
}
