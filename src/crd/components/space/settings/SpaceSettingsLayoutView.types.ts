/**
 * Public types for SpaceSettingsLayoutView. Plain TypeScript — no GraphQL
 * types, no Apollo imports. Consumed by the Layout mapper + data hook in
 * src/main/crdPages/topLevelPages/spaceSettings/layout/.
 */

export type LayoutColumnId = string;

export type LayoutCallout = {
  id: string;
  title: string;
  description: string;
  /** Canonical post URL (callout `profile.url`). Empty when unavailable — "View post" is hidden in that case. */
  profileUrl: string;
};

export type LayoutPoolColumn = {
  id: LayoutColumnId;
  title: string;
  description: string;
  isCurrentPhase: boolean;
  /**
   * Whether this phase is hidden from the member-facing navigation. UI-only — never
   * affects authorization or content access (anyone with a direct URL still reaches it).
   * `undefined` when the platform does not yet expose the per-phase `visible` flag, in
   * which case the Hide/Show affordance is suppressed (graceful degradation).
   */
  isHidden?: boolean;
  /**
   * Whether this column (tab/phase) may be deleted. The per-column Delete affordance is shown
   * only when the delete capability is present AND this is not `false`. The mapper sets `false`
   * for the four built-in L0 tabs (indices 0–3) to protect them, and `true` for every other
   * column (all subspace phases, and admin-added L0 tabs at index ≥ 4) — for subspaces the
   * flow's min-states limit, not position, ultimately governs removal. Optional so callers that
   * never set it (leaving it `undefined`) keep the deletable-as-before behaviour.
   */
  isDeletable?: boolean;
  /**
   * Per-phase post layout settings, used to pre-fill the Layout modal.
   * `undefined` before the server fields are available (graceful degradation — modal
   * opens with defaults).
   */
  layout?: PhaseLayoutInput;
  /**
   * The default Callout template currently set for this phase, if any.
   * `undefined` means no default template is set. Used by the Post Template modal
   * to decide whether to show the "Clear template" affordance.
   */
  defaultCalloutTemplate?: { id: string; displayName: string } | null;
  callouts: LayoutCallout[];
};

export type LayoutReorderTarget = {
  columnId: LayoutColumnId;
  index: number;
};

export type LayoutSaveBarState =
  | { kind: 'clean' }
  | { kind: 'dirty'; canSave: boolean }
  | { kind: 'saving' }
  | { kind: 'saveError'; message: string };

/**
 * Plain, CRD-safe union of the platform's sidebar widget vocabulary — the
 * client-side counterpart of the server's `SidebarWidget` enum. CRD
 * components never import the generated GraphQL enum (D-12); the
 * `crdPages` mapper translates between this and the wire enum.
 */
export type SidebarWidgetId =
  | 'intent'
  | 'about'
  | 'createPost'
  | 'applicationButton'
  | 'createSubspace'
  | 'subspaceLinks'
  | 'events'
  | 'updates'
  | 'contactLeads'
  | 'addUser'
  | 'virtualContributors'
  | 'guidelines'
  | 'index'
  | 'search'
  | 'community'
  | 'activity';

/** The full vocabulary (sixteen widgets), in the platform's canonical order. */
export const SIDEBAR_WIDGET_IDS: readonly SidebarWidgetId[] = [
  'intent',
  'about',
  'createPost',
  'applicationButton',
  'createSubspace',
  'subspaceLinks',
  'events',
  'updates',
  'contactLeads',
  'addUser',
  'virtualContributors',
  'guidelines',
  'index',
  'search',
  'community',
  'activity',
];

/**
 * The widgets each space level renders and offers in its sidebar editor, in
 * that level's editor order. Top-level Spaces use the full vocabulary; a
 * subspace has no Apply/Join, Contact Leads or Guidelines widget, and an L2
 * (which cannot have children) also drops Create Subspace and Subspaces.
 *
 * The server stores any widget at any level, so a stored value outside the
 * level's vocabulary (a top-level template applied to a subspace, an L1
 * template applied to an L2) is neither rendered nor offered — and is carried
 * back verbatim at its original index on save, never deleted.
 */
const SUBSPACE_L1_WIDGET_IDS: readonly SidebarWidgetId[] = [
  'intent',
  'about',
  'createPost',
  'addUser',
  'createSubspace',
  'search',
  'subspaceLinks',
  'community',
  'events',
  'index',
  'updates',
  'virtualContributors',
  'activity',
];

export const SIDEBAR_WIDGET_IDS_BY_LEVEL: Record<'L0' | 'L1' | 'L2', readonly SidebarWidgetId[]> = {
  L0: SIDEBAR_WIDGET_IDS,
  L1: SUBSPACE_L1_WIDGET_IDS,
  L2: SUBSPACE_L1_WIDGET_IDS.filter(id => id !== 'createSubspace' && id !== 'subspaceLinks'),
};

/** Per-phase layout settings passed from the Layout modal to the column menu handler. */
export type PhaseLayoutInput = {
  /** When true, posts in this phase start collapsed with a read-more affordance. */
  descriptionCollapsed: boolean;
  /** When false, publisher name, avatar, and publish date are hidden in the feed. */
  showPublishDetails: boolean;
  /** Ordered sidebar widgets configured for this phase/tab (FR-014). May be empty (FR-016). */
  sidebar: SidebarWidgetId[];
  /**
   * Stored sidebar values this client bundle does not recognize (a newer server
   * vocabulary during a staged deploy), with their original list indices.
   * Opaque passthrough: never rendered or edited, but MUST be carried back on
   * save so the full-replacement write never deletes them for everyone.
   */
  sidebarUnknown?: Array<{ index: number; value: string }>;
};

export type ColumnMenuActions = {
  onChangeActivePhase: (columnId: LayoutColumnId) => void;
  /** Set (templateId) or clear (null) this flow state's default Callout template. Fires the mutation immediately. */
  onSetAsDefaultCalloutTemplate: (columnId: LayoutColumnId, templateId: string | null) => void | Promise<void>;
  /** Open the shared template picker (Callout templates) to choose this flow state's default — the consumer hosts it. */
  onOpenDefaultCalloutTemplatePicker: (columnId: LayoutColumnId) => void;
  /** Fires mutation immediately — saves title + description to backend, cascades rename to callouts. */
  onSaveColumnDetails: (columnId: LayoutColumnId, title: string, description: string) => Promise<void>;
  /**
   * Persist layout settings for a phase (immediate-save, partial-update).
   * Only the `descriptionCollapsed` and `showPublishDetails` keys are sent;
   * other settings on the state are left unchanged.
   */
  onSaveLayout: (columnId: LayoutColumnId, layout: PhaseLayoutInput, layoutAtOpen: PhaseLayoutInput) => Promise<void>;
  /**
   * Phase delete (immediate-save). Only present when phase management is enabled
   * (subspaces) AND removing this phase would not violate the flow's min-states
   * limit. Consumers MUST hide the menu entry when undefined.
   */
  onDeletePhase?: (columnId: LayoutColumnId) => Promise<void>;
  /**
   * Toggle a phase's visibility in the member-facing menu (immediate-save). UI-only:
   * never changes content access. `nextHidden = true` hides the phase, `false` shows it.
   * Only present when the platform exposes the per-phase `visible` flag; consumers MUST
   * hide the Hide/Show menu entry (and the "Hidden" badge) when undefined.
   */
  onToggleVisibility?: (columnId: LayoutColumnId, nextHidden: boolean) => Promise<void>;
};
