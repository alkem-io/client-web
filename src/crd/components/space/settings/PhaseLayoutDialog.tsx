import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { GripVertical, LayoutDashboard } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { dialogSubmitMarker } from '@/crd/lib/dialogSubmitShortcut';
import { cn } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';
import { Checkbox } from '@/crd/primitives/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/crd/primitives/dialog';
import { Label } from '@/crd/primitives/label';
import { Switch } from '@/crd/primitives/switch';
import { SIDEBAR_WIDGET_IDS, type SidebarWidgetId } from './SpaceSettingsLayoutView.types';

export type PhaseLayoutValues = {
  descriptionCollapsed: boolean;
  showPublishDetails: boolean;
  /** Ordered sidebar widgets configured for this phase/tab. May be empty. */
  sidebar: SidebarWidgetId[];
  /**
   * Stored sidebar values this client bundle does not recognize (newer server
   * vocabulary). Opaque: the dialog never renders or edits them, but passes
   * them back through `onSave` untouched so the consumer's full-replacement
   * write can preserve them.
   */
  sidebarUnknown?: Array<{ index: number; value: string }>;
};

type PhaseLayoutDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Display name of the phase — shown in the dialog title for context. */
  phaseName: string;
  /** Current values pre-filled in the controls. */
  values: PhaseLayoutValues;
  /**
   * Persists the values when the admin clicks Save. May be async — the dialog awaits it
   * and only closes on success, so a failed save keeps the dialog open for retry rather
   * than silently discarding the edit.
   */
  onSave: (values: PhaseLayoutValues) => void | Promise<void>;
  /**
   * Whether the sidebar-widgets section is shown (default true). When false the section
   * is hidden entirely, but the stored `sidebar`/`sidebarUnknown` values still pass
   * through `onSave` untouched so hiding the controls never wipes the configuration.
   */
  sidebarSettingsEnabled?: boolean;
  /**
   * Sidebar-only mode (Customize Sidebar): the dialog shows only the widget section (no
   * description-height or publisher switches) under the Customize Sidebar title and help.
   * The switch values in `values` pass through `onSave` untouched.
   */
  sidebarOnly?: boolean;
  /** The widgets the editor may offer, in offering order (default: the full vocabulary).
   *  `values.sidebar` must stay within this list; the consumer moves any other stored value
   *  into `sidebarUnknown`, which round-trips untouched. */
  availableWidgets?: readonly SidebarWidgetId[];
  /** Words the widget labels for a subspace ("About this Subspace", FR-042). */
  subspace?: boolean;
};

/**
 * Per-phase Layout modal (US3, FR-010/FR-011).
 * Presentational CRD component — no GraphQL or business logic inside.
 * Allows the admin to set:
 *   - "Description height": Expanded / Collapsed (shown as a Switch labeled "Collapse descriptions")
 *   - "Publisher & Date": On / Off (shown as a Switch labeled "Show publisher & date")
 *
 * Styling mirrors the existing `EditDetailsDialog` in `LayoutPoolColumn.tsx`.
 */
export function PhaseLayoutDialog({
  open,
  onOpenChange,
  phaseName,
  values,
  onSave,
  sidebarSettingsEnabled = true,
  sidebarOnly = false,
  availableWidgets = SIDEBAR_WIDGET_IDS,
  subspace,
}: PhaseLayoutDialogProps) {
  const { t } = useTranslation('crd-spaceSettings');
  const context = subspace ? 'subspace' : undefined;

  const [descriptionCollapsed, setDescriptionCollapsed] = useState(values.descriptionCollapsed);
  const [showPublishDetails, setShowPublishDetails] = useState(values.showPublishDetails);
  const [sidebar, setSidebar] = useState<SidebarWidgetId[]>(values.sidebar);
  const [saving, setSaving] = useState(false);

  const toggleWidget = (widgetId: SidebarWidgetId) => {
    setSidebar(prev => (prev.includes(widgetId) ? prev.filter(id => id !== widgetId) : [...prev, widgetId]));
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSidebar(prev => {
      const oldIndex = prev.indexOf(active.id as SidebarWidgetId);
      const newIndex = prev.indexOf(over.id as SidebarWidgetId);
      if (oldIndex === -1 || newIndex === -1) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  const unselectedWidgets = availableWidgets.filter(widgetId => !sidebar.includes(widgetId));
  const showSidebarSection = sidebarOnly || sidebarSettingsEnabled;

  const handleSave = async () => {
    setSaving(true);
    try {
      // sidebarUnknown passes through untouched — see PhaseLayoutValues.
      await onSave({ descriptionCollapsed, showPublishDetails, sidebar, sidebarUnknown: values.sidebarUnknown });
      onOpenChange(false);
    } catch {
      // Persistence failed — keep the dialog open so the admin can retry. Error surfacing
      // (toast) is handled by the consumer / Apollo error layer, not this presentational dialog.
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={nextOpen => {
        // Don't allow closing (Esc / outside click) mid-save.
        if (!nextOpen && !saving) handleCancel();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LayoutDashboard aria-hidden="true" className="size-4" />
            {sidebarOnly
              ? t('layout.customizeSidebar.title')
              : t('layout.column.phaseLayout.dialogTitle', { phaseName })}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-6 py-2">
          {!sidebarOnly && (
            <>
              {/* Description height control */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                  <Label htmlFor="phase-description-height" className="text-body-emphasis cursor-pointer">
                    {t('layout.column.phaseLayout.descriptionHeight.label')}
                  </Label>
                  <p className="text-caption text-muted-foreground">
                    {descriptionCollapsed
                      ? t('layout.column.phaseLayout.descriptionHeight.collapsedHint')
                      : t('layout.column.phaseLayout.descriptionHeight.expandedHint')}
                  </p>
                </div>
                <Switch
                  id="phase-description-height"
                  checked={descriptionCollapsed}
                  onCheckedChange={setDescriptionCollapsed}
                  aria-label={t('layout.column.phaseLayout.descriptionHeight.switchLabel')}
                />
              </div>

              {/* Publisher & Date control */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                  <Label htmlFor="phase-show-publish-details" className="text-body-emphasis cursor-pointer">
                    {t('layout.column.phaseLayout.publishDetails.label')}
                  </Label>
                  <p className="text-caption text-muted-foreground">
                    {showPublishDetails
                      ? t('layout.column.phaseLayout.publishDetails.onHint')
                      : t('layout.column.phaseLayout.publishDetails.offHint')}
                  </p>
                </div>
                <Switch
                  id="phase-show-publish-details"
                  checked={showPublishDetails}
                  onCheckedChange={setShowPublishDetails}
                  aria-label={t('layout.column.phaseLayout.publishDetails.switchLabel')}
                />
              </div>
            </>
          )}

          {/* Sidebar widgets — the offered vocabulary, selected first in saved order. The
              per-phase section is hidden on subspaces (sidebarSettingsEnabled=false; the
              subspace sidebar is edited through Customize Sidebar, i.e. sidebarOnly), and
              the stored values still round-trip through onSave untouched. */}
          {showSidebarSection && (
            <div className="flex flex-col gap-2">
              {sidebarOnly ? (
                <p className="text-caption text-muted-foreground">{t('layout.customizeSidebar.help')}</p>
              ) : (
                <div className="flex flex-col gap-0.5">
                  <Label className="text-body-emphasis">{t('layout.column.sidebarDialog.title')}</Label>
                  <p className="text-caption text-muted-foreground">{t('layout.column.sidebarDialog.help')}</p>
                </div>
              )}

              {/* Customize Sidebar edits one sidebar for the whole subspace, so its note says so. */}
              {sidebar.length === 0 && (
                <p className="text-caption text-muted-foreground">
                  {sidebarOnly ? t('layout.customizeSidebar.emptyNote') : t('layout.column.sidebarDialog.emptyNote')}
                </p>
              )}

              <div className="flex flex-col gap-1 max-h-64 overflow-y-auto">
                {/* Selected widgets — drag the handle to reorder (FR-011). */}
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={sidebar} strategy={verticalListSortingStrategy}>
                    {/* biome-ignore lint/a11y/noRedundantRoles: Tailwind preflight removes list-style */}
                    {/* biome-ignore lint/a11y/useSemanticElements: role="list" needed to restore semantics after Tailwind reset */}
                    <ul role="list" className="flex flex-col gap-1">
                      {sidebar.map(widgetId => {
                        const widgetLabel = t(`layout.column.sidebarDialog.widgets.${widgetId}`, { context });
                        return (
                          <SortableWidgetRow
                            key={widgetId}
                            widgetId={widgetId}
                            label={widgetLabel}
                            onToggle={() => toggleWidget(widgetId)}
                            toggleAriaLabel={t('layout.column.sidebarDialog.toggleAriaLabel', { widget: widgetLabel })}
                            dragHandleAriaLabel={t('layout.column.sidebarDialog.dragHandleAriaLabel', {
                              widget: widgetLabel,
                            })}
                          />
                        );
                      })}
                    </ul>
                  </SortableContext>
                </DndContext>

                {/* Unselected widgets — check to add (appended to the end of the order). */}
                {/* biome-ignore lint/a11y/noRedundantRoles: Tailwind preflight removes list-style */}
                {/* biome-ignore lint/a11y/useSemanticElements: role="list" needed to restore semantics after Tailwind reset */}
                <ul role="list" className="flex flex-col gap-1">
                  {unselectedWidgets.map(widgetId => {
                    const widgetLabel = t(`layout.column.sidebarDialog.widgets.${widgetId}`, { context });
                    return (
                      <li key={widgetId} className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50">
                        {/* Spacer aligns the checkbox with the selected rows' drag handle. */}
                        <span className="size-7 shrink-0" aria-hidden="true" />
                        <Checkbox
                          id={`sidebar-widget-${widgetId}`}
                          checked={false}
                          onCheckedChange={() => toggleWidget(widgetId)}
                          aria-label={t('layout.column.sidebarDialog.toggleAriaLabel', { widget: widgetLabel })}
                        />
                        <Label
                          htmlFor={`sidebar-widget-${widgetId}`}
                          className="flex-1 cursor-pointer text-body text-muted-foreground"
                        >
                          {widgetLabel}
                        </Label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={handleCancel} disabled={saving}>
            {t('layout.column.phaseLayout.cancel')}
          </Button>
          <Button {...dialogSubmitMarker} type="button" onClick={handleSave} disabled={saving} aria-busy={saving}>
            {saving ? t('layout.column.phaseLayout.saving') : t('layout.column.phaseLayout.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type SortableWidgetRowProps = {
  widgetId: SidebarWidgetId;
  label: string;
  onToggle: () => void;
  toggleAriaLabel: string;
  dragHandleAriaLabel: string;
};

function SortableWidgetRow({
  widgetId,
  label,
  onToggle,
  toggleAriaLabel,
  dragHandleAriaLabel,
}: SortableWidgetRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: widgetId });

  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50',
        isDragging && 'bg-card shadow-md ring-2 ring-ring/50'
      )}
    >
      <button
        type="button"
        className="flex size-7 shrink-0 cursor-grab items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={dragHandleAriaLabel}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" aria-hidden="true" />
      </button>
      <Checkbox
        id={`sidebar-widget-${widgetId}`}
        checked={true}
        onCheckedChange={onToggle}
        aria-label={toggleAriaLabel}
      />
      <Label htmlFor={`sidebar-widget-${widgetId}`} className="flex-1 cursor-pointer text-body">
        {label}
      </Label>
    </li>
  );
}
