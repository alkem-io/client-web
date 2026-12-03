import { SidebarWidget } from '@/core/apollo/generated/graphql-schema';
import {
  SIDEBAR_WIDGET_IDS,
  type SidebarWidgetId,
} from '@/crd/components/space/settings/SpaceSettingsLayoutView.types';

export type { SidebarWidgetId };
/** Re-export the canonical CRD-safe sidebar widget vocabulary + ordering. */
export { SIDEBAR_WIDGET_IDS };

const WIRE_TO_WIDGET_ID: Record<string, SidebarWidgetId> = {
  [SidebarWidget.Intent]: 'intent',
  [SidebarWidget.About]: 'about',
  [SidebarWidget.CreatePost]: 'createPost',
  [SidebarWidget.ApplicationButton]: 'applicationButton',
  [SidebarWidget.CreateSubspace]: 'createSubspace',
  [SidebarWidget.SubspaceLinks]: 'subspaceLinks',
  [SidebarWidget.Events]: 'events',
  [SidebarWidget.Updates]: 'updates',
  [SidebarWidget.ContactLeads]: 'contactLeads',
  [SidebarWidget.AddUser]: 'addUser',
  [SidebarWidget.VirtualContributors]: 'virtualContributors',
  [SidebarWidget.Guidelines]: 'guidelines',
  [SidebarWidget.Index]: 'index',
  [SidebarWidget.Search]: 'search',
  [SidebarWidget.Community]: 'community',
  [SidebarWidget.Activity]: 'activity',
};

const WIDGET_ID_TO_WIRE: Record<SidebarWidgetId, SidebarWidget> = {
  intent: SidebarWidget.Intent,
  about: SidebarWidget.About,
  createPost: SidebarWidget.CreatePost,
  applicationButton: SidebarWidget.ApplicationButton,
  createSubspace: SidebarWidget.CreateSubspace,
  subspaceLinks: SidebarWidget.SubspaceLinks,
  events: SidebarWidget.Events,
  updates: SidebarWidget.Updates,
  contactLeads: SidebarWidget.ContactLeads,
  addUser: SidebarWidget.AddUser,
  virtualContributors: SidebarWidget.VirtualContributors,
  guidelines: SidebarWidget.Guidelines,
  index: SidebarWidget.Index,
  search: SidebarWidget.Search,
  community: SidebarWidget.Community,
  activity: SidebarWidget.Activity,
};

/**
 * The widget id a stored wire value renders as at a level whose vocabulary is
 * `vocabulary`, or `undefined` when it does not render there. A value this
 * bundle does not know, a value meaningless at this level (e.g. Create
 * Subspace on an L2) and a top-level-only value on a subspace are all handled
 * by this one rule: not rendered, not offered, carried back on save.
 */
const toLevelWidgetId = (wireValue: string, vocabulary: readonly SidebarWidgetId[]): SidebarWidgetId | undefined => {
  const widgetId = WIRE_TO_WIDGET_ID[wireValue];
  return widgetId && vocabulary.includes(widgetId) ? widgetId : undefined;
};

/**
 * Resolves a state's stored `sidebar` (wire enum values) into the ordered,
 * CRD-safe widget plan: values outside `vocabulary` (unknown to this bundle —
 * forward compatibility with a newer server vocabulary — or not applicable
 * at the rendering level) are silently dropped, and duplicates are removed,
 * first occurrence wins (defensive; the server already dedupes on read).
 * `null`/`undefined` resolves to an empty plan — the server contract
 * guarantees NonNull, so this is a defensive fallback only.
 *
 * `vocabulary` defaults to the full top-level list; subspaces pass their
 * level's list from `SIDEBAR_WIDGET_IDS_BY_LEVEL`.
 */
export function resolveSidebarPlan(
  sidebar: readonly string[] | null | undefined,
  vocabulary: readonly SidebarWidgetId[] = SIDEBAR_WIDGET_IDS
): SidebarWidgetId[] {
  if (!sidebar) return [];

  const plan: SidebarWidgetId[] = [];
  const seen = new Set<SidebarWidgetId>();

  for (const wireValue of sidebar) {
    const widgetId = toLevelWidgetId(wireValue, vocabulary);
    if (!widgetId || seen.has(widgetId)) continue;
    seen.add(widgetId);
    plan.push(widgetId);
  }

  return plan;
}

/** A stored wire value this client bundle does not recognize, with its original
 *  position in the stored list. During a staged deploy the server may know a
 *  13th widget this bundle doesn't; the Layout editor must carry such values
 *  opaquely across its read→edit→save round trip, because the server treats an
 *  explicit `sidebar` array as full replacement — writing back the filtered
 *  list would permanently delete the unknown widget for everyone. */
export type UnknownSidebarEntry = { index: number; value: string };

/** Collects the wire values `resolveSidebarPlan` would drop as out-of-vocabulary
 *  (for the same `vocabulary`), keeping their original indices so
 *  `toWireSidebar` can re-insert them. */
export function extractUnknownSidebarEntries(
  sidebar: readonly string[] | null | undefined,
  vocabulary: readonly SidebarWidgetId[] = SIDEBAR_WIDGET_IDS
): UnknownSidebarEntry[] {
  if (!sidebar) return [];
  const unknown: UnknownSidebarEntry[] = [];
  sidebar.forEach((value, index) => {
    if (!toLevelWidgetId(value, vocabulary)) unknown.push({ index, value });
  });
  return unknown;
}

/** Maps a plain CRD widget-id plan back to the generated wire enum, for the
 *  Settings > Layout editor's save payload. When `unknownEntries` (from
 *  `extractUnknownSidebarEntries` at read time) is provided, those values are
 *  re-inserted at their original indices (clamped to the outgoing length) so
 *  the full-replacement write never deletes a newer server vocabulary the
 *  editor couldn't render. */
export function toWireSidebar(
  plan: readonly SidebarWidgetId[],
  unknownEntries?: readonly UnknownSidebarEntry[]
): SidebarWidget[] {
  return mergeSidebarEntries(
    plan.map(widgetId => WIDGET_ID_TO_WIRE[widgetId]),
    unknownEntries
  );
}

export function nativeSidebarValues(
  sidebar: readonly SidebarWidgetId[],
  unknownEntries?: readonly UnknownSidebarEntry[]
): string[] {
  return mergeSidebarEntries<string>([...sidebar], unknownEntries);
}

export function nativeSidebarLayout(
  stored: readonly string[],
  vocabulary: readonly SidebarWidgetId[] = SIDEBAR_WIDGET_IDS
): { sidebar: SidebarWidgetId[]; sidebarUnknown: UnknownSidebarEntry[] } {
  const sidebar = new Set<SidebarWidgetId>();
  const sidebarUnknown: UnknownSidebarEntry[] = [];
  stored.forEach((value, index) => {
    const widget = vocabulary.find(id => id === value);
    if (widget) sidebar.add(widget);
    else sidebarUnknown.push({ index, value });
  });
  return { sidebar: [...sidebar], sidebarUnknown };
}

function mergeSidebarEntries<T extends string>(entries: T[], unknownEntries?: readonly UnknownSidebarEntry[]): T[] {
  if (!unknownEntries?.length) return entries;
  for (const entry of [...unknownEntries].sort((a, b) => a.index - b.index)) {
    const index = Math.max(0, Math.min(entry.index, entries.length));
    entries.splice(index, 0, entry.value as T);
  }
  return entries;
}

export type SidebarWidgetSkipFlags = Record<SidebarWidgetId, boolean>;

/**
 * Derives a `skip` flag per widget in the full vocabulary — `true` when the
 * widget is NOT in the resolved plan. The sidebar connector calls every
 * widget's data hook unconditionally (Rules of Hooks) and passes these flags
 * as `skip:`, so a query never fires for a widget absent from the active
 * tab's configuration (FR-019/SC-008 fetch parity).
 */
export function deriveWidgetSkips(plan: readonly SidebarWidgetId[]): SidebarWidgetSkipFlags {
  const configured = new Set(plan);
  const skips = {} as SidebarWidgetSkipFlags;
  for (const widgetId of SIDEBAR_WIDGET_IDS) {
    skips[widgetId] = !configured.has(widgetId);
  }
  return skips;
}
