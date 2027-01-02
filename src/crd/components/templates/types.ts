/**
 * Plain-TypeScript prop types for the CRD templates kit (098-crd-templates).
 *
 * Everything here is design-system-layer only: no GraphQL generated types, no MUI, no Apollo.
 * The integration layer under `src/main/crdPages/templates/` maps GraphQL shapes onto these.
 *
 * `FramingKind` is re-exported from the existing CRD callout-layer `FramingChip` union — there is
 * no parallel framing-kind enum (the Callout template form reuses the callout-authoring connectors).
 */

import type { ReactNode } from 'react';
import type { ClassificationCardinality, ClassificationValueData } from '@/crd/components/classification/types';
import type { FormQuestionKind, FramingChip } from '@/crd/forms/callout/types';
import type { MarkdownUploadProps } from '@/crd/forms/markdown/MarkdownEditor';

// ---------------------------------------------------------------------------
// Template type union + ordering
// ---------------------------------------------------------------------------

/** String-union template type used everywhere in CRD (NOT the GraphQL `TemplateType` enum). */
export type TemplateType = 'space' | 'callout' | 'whiteboard' | 'post' | 'communityGuidelines' | 'classification';

type ContributionType = 'post' | 'whiteboard' | 'link' | 'memo' | 'document';

/** Order in which sections render in the manager view (fixed). */
export const TEMPLATE_TYPE_ORDER: readonly TemplateType[] = [
  'space',
  'callout',
  'whiteboard',
  'post',
  // Classification above community guidelines — product#2161 designs place the
  // Classification Templates section directly above Community Guidelines in
  // every library surface (space library, platform library, pack).
  'classification',
  'communityGuidelines',
] as const;

/**
 * Framing kind — re-exports the existing CRD callout-layer `FramingChip` union
 * (`src/crd/forms/callout/types.ts`). Mapping to the server enum `CalloutFramingType`:
 *   'none' ⇄ None (plain text) · 'whiteboard' ⇄ Whiteboard · 'memo' ⇄ Memo ·
 *   'document' ⇄ CollaboraDocument · 'cta' ⇄ Link · 'image' ⇄ MediaGallery · 'poll' ⇄ Poll
 */
export type FramingKind = FramingChip;

// ---------------------------------------------------------------------------
// Card / section / action data
// ---------------------------------------------------------------------------

/** Minimal shape every template card needs (manager list, picker, library gallery, preview header). */
export type TemplateCardData = {
  id: string;
  type: TemplateType;
  /** profile.displayName — required, non-empty. */
  name: string;
  /** profile.description ?? '' */
  description: string;
  /** profile.tagset?.tags ?? [] */
  tags: string[];
  /** profile.visual?.uri || undefined — undefined ⇒ component renders the pickColorFromId gradient. */
  bannerUrl?: string;
  /** pickColorFromId(template.id) — banner/avatar deterministic fallback colour. */
  color: string;
  /** profile.url — for "open detail" links (library / pack-profile contexts). */
  url?: string;
  /** Owning pack name etc. — only set in library / account-source contexts. */
  ownerLabel?: string;
  ownerUrl?: string;
  /**
   * Classification-only card header data (product#2161): the card renders a
   * cardinality badge + a preview of the value set (authored order, FR-002b)
   * instead of the banner/gradient. Ignored for every other type.
   */
  classification?: {
    cardinality: ClassificationCardinality;
    /** Value display labels, authored order — the card previews the first few. */
    valueLabels: string[];
  };
};

export type TemplateCategorySection = {
  type: TemplateType;
  templates: TemplateCardData[];
};

export type TemplateAction = 'preview' | 'edit' | 'duplicate' | 'delete';

// ---------------------------------------------------------------------------
// Manager view props
// ---------------------------------------------------------------------------

export type TemplatesManagerViewProps = {
  holderKind: 'space' | 'innovationPack';
  categories: TemplateCategorySection[];
  loading?: boolean;
  /** Id of the template currently mid-duplicate — shows a "Creating…" spinner on that row/section. */
  duplicatingId?: string | null;
  /** Id of the template currently mid-delete — shows a "Deleting…" spinner and hides the row optimistically. */
  deletingId?: string | null;
  // No per-type authorization — the gate is page access. In a management context the consumer wires
  // these as `() => true`; in a read-only context (pack public profile) as `() => false`. No `isCustom` gate.
  canCreate: (type: TemplateType) => boolean;
  canEdit: (type: TemplateType) => boolean;
  canDelete: (type: TemplateType) => boolean;
  /** `() => true` only for a Space holder in a management context (Import is Space-only). */
  canImport: (type: TemplateType) => boolean;
  onCreate: (type: TemplateType) => void;
  onImport: (type: TemplateType) => void;
  onTemplateAction: (id: string, action: TemplateAction) => void;
  /**
   * Read-only presentation (pack public profile). When true, each card's kebab is reduced to Preview only —
   * Duplicate/Edit/Delete are omitted regardless of the `can*` predicates (Duplicate writes into the holder's
   * own set, which a public-profile viewer cannot do). Management contexts leave this unset.
   */
  readOnly?: boolean;
  className?: string;
};

// ---------------------------------------------------------------------------
// Preview content (read-only, fully-loaded shape produced by templateContentMapper)
// ---------------------------------------------------------------------------

/** A Form template's definition as the read-only preview shows it. */
export type TemplateFormPreview = {
  title?: string;
  description?: string;
  questions: {
    prompt: string;
    explanation?: string;
    type: FormQuestionKind;
    required: boolean;
    /** Option labels, in order; empty for the text kinds. */
    options: string[];
  }[];
};

export type TemplateContent =
  | {
      type: 'callout';
      /** Source callout id used for server-side copying of internal defaults. */
      sourceCalloutId?: string;
      framingKind: FramingKind;
      framingTitle: string;
      /** markdown */
      framingDescription: string;
      /**
       * When `framingKind === 'whiteboard'` — the server-rendered preview image URL
       * (`framing.whiteboard.profile.preview.uri`). The preview surface renders this as an
       * `<img>` instead of the placeholder text. D16, 2026-05-18. Mirrors `previewImageUrl`
       * on the `type: 'whiteboard'` branch.
       */
      framingWhiteboardPreviewImageUrl?: string;
      /** markdown — when framingKind === 'memo' */
      framingMemoContent?: string;
      /** when framingKind === 'document' — read-only title/placeholder (the live Collabora service is not embedded in a preview) */
      framingCollaboraDoc?: { displayName: string; documentType?: string };
      /** when framingKind === 'cta' (link) */
      framingLinks?: { name: string; uri: string }[];
      /** when framingKind === 'image' (media-gallery) */
      framingMediaImages?: { uri: string; alt?: string }[];
      /** when framingKind === 'poll' — rendered read-only in the preview */
      framingPoll?: { question: string; options?: string[] };
      /** when framingKind === 'form' — the definition only (a template never holds responses) */
      framingForm?: TemplateFormPreview;
      /**
       * `framing.profile.references` — the *calloutReferences* the template editor produces
       * (distinct from `framingLinks`, which is the *cta* framing's single Link entity).
       * Rendered as external links in `CalloutTemplatePreview` via `ReferencesAndTagsStrip`,
       * matching the in-feed `CalloutDetailDialog`'s rendering. D19, 2026-05-18.
       */
      references?: { id: string; name: string; uri: string; description?: string }[];
      allowedContributionTypes: ContributionType[];
      commentsEnabled: boolean;
      /** markdown */
      defaultPostDescription?: string;
      /** Whether this callout template has a canonical default whiteboard snapshot. */
      defaultWhiteboardAvailable?: boolean;
      /** The default title new whiteboard contributions are created with (`contributionDefaults.defaultDisplayName`). */
      defaultWhiteboardName?: string;
    }
  | {
      type: 'whiteboard';
      previewImageUrl?: string;
      /**
       * The SOURCE whiteboard's id. Its stored content is WS-only (unreadable on the client),
       * so duplicate / import-from-library pass this id and the server copies the source's
       * snapshot into the new template's whiteboard on create.
       */
      sourceWhiteboardId?: string;
    }
  | {
      type: 'post';
      /** markdown */
      defaultDescription: string;
    }
  | {
      type: 'space';
      /** innovation-flow states (phases), in display order */
      phases: { name: string; description?: string }[];
      /** starter callouts, each tagged with the phase (flow state) it belongs to so the preview can group them */
      starterCallouts: {
        name: string;
        framingKind: FramingKind;
        /** displayName of the flow state this callout belongs to — drives per-phase grouping in the preview */
        flowStateName?: string;
        /** markdown framing description, shown when the callout row is expanded */
        description?: string;
      }[];
      subspaceTemplates: { id: string; name: string; bannerUrl?: string; isPrivate: boolean }[];
    }
  | {
      type: 'communityGuidelines';
      /** the guidelines' displayName — a distinct field (V5) */
      title: string;
      /** markdown */
      guidelinesMarkdown: string;
      references: ReferenceRow[];
    }
  | {
      type: 'classification';
      cardinality: ClassificationCardinality;
      /** The value set, in authored order — never re-sorted (FR-002b). */
      values: ClassificationValueData[];
    };

export type TemplateContentPreviewProps = {
  content: TemplateContent;
  /** Loading skeleton while the lazy content query resolves (role="status" + aria-label). */
  loading?: boolean;
  className?: string;
};

export type TemplatePreviewDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Header info (name, type, banner) — available before the heavy content loads. */
  header: TemplateCardData;
  content?: TemplateContent;
  contentLoading: boolean;
  contentError?: string;
  /** Shown only when the viewer may edit this template. */
  onEdit?: () => void;
};

// ---------------------------------------------------------------------------
// Reference rows
// ---------------------------------------------------------------------------

/** A reference link row in the CG template / pack / guidelines editors. */
export type ReferenceRow = { id?: string; name: string; uri: string; description?: string };

// ---------------------------------------------------------------------------
// Form values (controlled by `src/main/crdPages/templates/useTemplateForms.ts`)
// ---------------------------------------------------------------------------

export type TemplateCommonValues = {
  /** required, non-empty */
  name: string;
  description: string;
  tags: string[];
};

export type CalloutTemplateValues = TemplateCommonValues & {
  type: 'callout';
  framingKind: FramingKind;
  framingTitle: string;
  framingDescription: string;
  framingMemoContent?: string;
  framingCollaboraDoc?: { displayName?: string; documentType?: string; uploadFile?: File };
  framingLinks?: { name: string; uri: string }[];
  framingMediaFiles?: File[];
  framingPoll?: { question?: string; options?: string[] };
  allowedContributionTypes: ContributionType[];
  commentsEnabled: boolean;
  defaultPostDescription?: string;
  defaultWhiteboardAvailable?: boolean;
};

export type WhiteboardTemplateValues = TemplateCommonValues & {
  type: 'whiteboard';
  /** Source whiteboard id threaded to the server so it copies the source snapshot on create. */
  sourceWhiteboardId?: string;
};

export type PostTemplateValues = TemplateCommonValues & {
  type: 'post';
  defaultDescription: string;
};

export type SpaceTemplateValues = TemplateCommonValues & {
  type: 'space';
  /** id of the space/subspace whose structure to copy. Required to CREATE; on EDIT it may be re-selected to re-capture. */
  sourceSpaceId?: string;
  /** include nested subspaces in the captured structure */
  recursive: boolean;
};

export type CommunityGuidelinesTemplateValues = TemplateCommonValues & {
  type: 'communityGuidelines';
  /** the guidelines' displayName — a distinct field, required — separate from `name` (the template's own name) */
  title: string;
  guidelinesMarkdown: string;
  references: ReferenceRow[];
};

/**
 * A value row as authored in the form: `id` is the OPTIONAL override
 * (FR-002c) — the UI must not require it, so leaving it blank is the normal
 * path and the id is slugified from `label` server-side.
 */
export type ClassificationTemplateValueRow = { id?: string; label: string };

export type ClassificationTemplateValues = TemplateCommonValues & {
  type: 'classification';
  cardinality: ClassificationCardinality;
  /** Authored order, preserved verbatim — never re-sorted (FR-002b). */
  values: ClassificationTemplateValueRow[];
};

export type TemplateFormValues =
  | CalloutTemplateValues
  | WhiteboardTemplateValues
  | PostTemplateValues
  | SpaceTemplateValues
  | CommunityGuidelinesTemplateValues
  | ClassificationTemplateValues;

/** Per-field validation errors (any subset of the form's keys, plus indexed keys for list rows). */
export type TemplateFormErrors = Partial<Record<string, string>>;

export type TemplateFormDialogProps = {
  open: boolean;
  /** 'create' shows the type fixed (chosen before opening); 'edit' loads existing values. */
  intent: 'create' | 'edit';
  /** Drives the title only — the body is `perTypeFormSlot`. */
  type: TemplateType;
  /** Common-fields value (name/description/tags). The per-type values live in the slot's own controlled state. */
  commonValue: TemplateCommonValues;
  commonErrors: TemplateFormErrors;
  onCommonChange: (next: TemplateCommonValues) => void;
  /** The per-type form, assembled by the integration layer (`useTemplateForms`). The dialog renders it as-is. */
  perTypeFormSlot: ReactNode;
  /** True while the create/update mutation (+ any uploads) is in flight — disables Save, shows aria-busy. */
  submitting: boolean;
  /** True while a reference file of the form is uploading — disables Save only. */
  uploading?: boolean;
  onSubmit: () => void;
  /** Closing with unsaved changes triggers an internal DiscardChangesDialog when `isDirty` is true. */
  onCancel: () => void;
  /** When true and the user requests close, show a discard-changes confirmation first. */
  isDirty?: boolean;
};

// Each per-type form receives a narrowed value + onChange + errors.
export type PostTemplateFormProps = {
  value: PostTemplateValues;
  errors: TemplateFormErrors;
  onChange: (next: PostTemplateValues) => void;
} & MarkdownUploadProps;
export type CommunityGuidelinesTemplateFormProps = {
  value: CommunityGuidelinesTemplateValues;
  errors: TemplateFormErrors;
  onChange: (next: CommunityGuidelinesTemplateValues) => void;
  /**
   * Per-row paperclip file-attach for the references editor (D24). Uploads a file and resolves the
   * stored URL, written into the row's `uri`. Wired by `useTemplateForms`' `referenceUpload` arg to the
   * holder bucket (`temporaryLocation: true`); omit to hide the paperclip (read-only / provider-less callers).
   */
  onReferenceFileUpload?: (file: File) => Promise<string | null>;
  /** `accept` attribute for the references file picker. */
  referenceUploadAccept?: string;
  /** Disables the references paperclips (e.g. while the template saves). */
  disabled?: boolean;
} & MarkdownUploadProps;
export type ClassificationTemplateFormProps = {
  value: ClassificationTemplateValues;
  errors: TemplateFormErrors;
  onChange: (next: ClassificationTemplateValues) => void;
};

export type SpaceTemplateFormProps = {
  value: SpaceTemplateValues;
  errors: TemplateFormErrors;
  onChange: (next: SpaceTemplateValues) => void;
  /**
   * Current value of the URL input the user pastes a space URL into.
   * Mirrors the legacy MUI `SpaceContentFromSpaceUrlForm` UX.
   */
  url: string;
  onUrlChange: (next: string) => void;
  /** Fired when the user clicks the "Use this space" button. */
  onUseUrl: () => void;
  /** True while the URL resolver + space-content + privilege check is in flight. */
  urlResolving: boolean;
  /** Error from the most recent "Use this space" attempt (empty URL, invalid URL, no rights, not found, ...). */
  urlError?: string;
  /** Once a source space has been resolved, its display name (shown in the "selected" state). */
  sourceDisplayName?: string;
  /** Once a source space has been resolved, its avatar URL (optional, shown in the "selected" state). */
  sourceAvatarUrl?: string;
  /** Read-only preview of the captured structure once content has been fetched (optional). */
  capturedStructure?: Extract<TemplateContent, { type: 'space' }>;
};

// ---------------------------------------------------------------------------
// Picker
// ---------------------------------------------------------------------------

export type TemplatePickerSourceKey = 'space' | 'account' | 'platform';

export type TemplatePickerSource = {
  key: TemplatePickerSourceKey;
  /** Cards already filtered to the allowed type(s) for this picker instance. */
  templates: TemplateCardData[];
  /** True while this source's query is still loading (renders a skeleton row). */
  loading?: boolean;
};

type TemplatePickerCommon = {
  open: boolean;
  onClose: () => void;
  /** Source sections in render order. In 'import' mode this never includes a 'space' source. */
  sources: TemplatePickerSource[];
  /** Free-text filter value over name/description/tags (controlled). */
  search: string;
  onSearchChange: (next: string) => void;
  /** Overall loading (e.g. resolving the destination templates set id). */
  loading?: boolean;
  /** Ask the consumer to lazy-load the full content of `templateId` for the preview pane. */
  onPreview: (templateId: string) => void;
  /** Id of the template currently shown in the preview pane — drives the pane's action button. */
  previewId?: string;
  /** The lazily-loaded preview content; `undefined` while loading. */
  previewContent?: TemplateContent;
  previewLoading: boolean;
  previewNotice?: string;
  className?: string;
};

export type TemplatePickerImportProps = TemplatePickerCommon & {
  mode: 'import';
  /** Template ids already present in the destination set — rendered as "in this set" + removable. */
  alreadyInSet: ReadonlySet<string>;
  /** Add a copy of `templateId` to the destination set. Dialog stays open. */
  onImport: (templateId: string) => void;
  /** Remove a template from the destination set (goes through ConfirmationDialog at the consumer). */
  onRemoveFromSet: (templateId: string) => void;
};

export type TemplatePickerSelectProps = TemplatePickerCommon & {
  mode: 'select';
  /** Restrict the picker to these template type(s) — usually a single type. */
  allowedTypes: TemplateType[];
  /** Currently-selected template id, if any. */
  selectedId?: string;
  /** Choose a template (or `null` to clear / "no template / start blank"). Selecting a template closes the dialog. */
  onSelect: (templateId: string | null) => void;
};

export type TemplatePickerProps = TemplatePickerImportProps | TemplatePickerSelectProps;

// ---------------------------------------------------------------------------
// Community Guidelines editor (FR-038) — host for apply / save-as-template
// ---------------------------------------------------------------------------

export type CommunityGuidelinesEditorValue = {
  /** the guidelines' displayName (the "title") */
  title: string;
  /** the guidelines text (markdown) */
  bodyMarkdown: string;
  references: ReferenceRow[];
};

export type CommunityGuidelinesEditorErrors = {
  title?: string;
  references?: (string | undefined)[];
};
