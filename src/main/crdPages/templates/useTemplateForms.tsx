import { useApolloClient } from '@apollo/client';
import { omit } from 'lodash-es';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import { CalloutVisibility } from '@/core/apollo/generated/graphql-schema';
import {
  useNativeCreateManagedTemplateMutation,
  useNativeDeleteManagedTemplateMutation,
  useNativeUpdateManagedTemplateMutation,
  useRequestVisualUploadMutation,
  useSettingsCaptureTemplateMutation,
  useSettingsSaveAsResolveSourceLazyQuery,
  useSettingsUpdateTemplatePostMutation,
  useWhiteboardDeleteDocumentMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import {
  DocDraftPurpose,
  DocType,
  type TemplateInitInput,
  TemplateKind,
} from '@/core/apollo/generated-v2/graphql-schema';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ClassificationTemplateForm } from '@/crd/components/templates/forms/ClassificationTemplateForm';
import { CommunityGuidelinesTemplateForm } from '@/crd/components/templates/forms/CommunityGuidelinesTemplateForm';
import { PostTemplateForm } from '@/crd/components/templates/forms/PostTemplateForm';
import { SpaceTemplateForm } from '@/crd/components/templates/forms/SpaceTemplateForm';
import type {
  CommunityGuidelinesTemplateValues,
  TemplateCommonValues,
  TemplateContent,
  TemplateFormErrors,
  TemplateFormValues,
  TemplateType,
} from '@/crd/components/templates/types';
import type { MarkdownUploadProps } from '@/crd/forms/markdown/MarkdownEditor';
import { fileIdFromUrl } from '@/crd/lib/utils';
import { calloutBlueprint } from '@/domain/collaboration/calloutsSet/useCalloutCreation/calloutBlueprint';
import {
  useWhiteboardDraft,
  type WhiteboardDraftLifecycle,
} from '@/domain/collaboration/whiteboard/WhiteboardDraft/useWhiteboardDraft';
import useLoadingState from '@/domain/shared/utils/useLoadingState';
import { mapFormToCalloutCreationInput } from '@/main/crdPages/space/callout/calloutFormMapper';
import {
  useCalloutDocumentDraft,
  useOfficeDocumentImport,
} from '@/main/crdPages/space/callout/useOfficeDocumentImport';
import { type CalloutFormValues, useCrdCalloutForm } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import { uploadNativeFileId } from '@/main/crdPages/utils/uploadNativeFile';
import { CalloutTemplateForm } from './CalloutTemplateForm';
import { calloutEditsToPostUpdate, capturedTemplatePostUpdate, capturedTemplateUnsaved } from './calloutTemplateEdits';
import { classificationValueKeys } from './classificationValueKeys';
import { useReportTemplateFailure } from './settingsTemplates/useReportTemplateFailure';
import { dropCachedTemplateLists, loadLiveTemplateSource } from './settingsTemplates/useSettingsSaveSpaceAsTemplate';
import { WhiteboardTemplateFormConnector } from './WhiteboardTemplateFormConnector';

// ---------------------------------------------------------------------------
// Empty per-type values
// ---------------------------------------------------------------------------

const EMPTY_COMMON: TemplateCommonValues = { name: '', description: '', tags: [] };

function emptyValuesFor(type: TemplateType): TemplateFormValues {
  switch (type) {
    case 'post':
      return { ...EMPTY_COMMON, type: 'post', defaultDescription: '' };
    case 'whiteboard':
      return { ...EMPTY_COMMON, type: 'whiteboard' };
    case 'communityGuidelines':
      return { ...EMPTY_COMMON, type: 'communityGuidelines', title: '', guidelinesMarkdown: '', references: [] };
    case 'space':
      return { ...EMPTY_COMMON, type: 'space', recursive: true };
    case 'classification':
      // Start with no rows — "0 values defined" until the first quick-add (product#2161 design 04).
      return { ...EMPTY_COMMON, type: 'classification', cardinality: 'MULTI_SELECT', values: [] };
    case 'callout':
      return {
        ...EMPTY_COMMON,
        type: 'callout',
        framingKind: 'none',
        framingTitle: '',
        framingDescription: '',
        allowedContributionTypes: [],
        commentsEnabled: true,
      };
  }
}

// ---------------------------------------------------------------------------
// CRD form values → generated create-mutation inputs (no loose casts)
// ---------------------------------------------------------------------------

function nativeTemplateInit(values: TemplateFormValues): { kind: TemplateKind; init: TemplateInitInput } | undefined {
  switch (values.type) {
    case 'post':
      return { kind: TemplateKind.ResponseDefault, init: { section: { value: values.defaultDescription } } };
    case 'communityGuidelines':
      return {
        kind: TemplateKind.Guidelines,
        init: {
          section: {
            value: { displayName: values.title, description: values.guidelinesMarkdown },
            links: values.references
              .filter(reference => reference.uri.trim())
              .map(reference => ({
                uri: reference.uri.trim(),
                title: reference.name.trim(),
                description: reference.description,
                file: fileIdFromUrl(reference.uri),
              })),
          },
        },
      };
    case 'classification': {
      const rows = values.values.filter(value => value.label.trim());
      const keys = classificationValueKeys(rows);
      return {
        kind: TemplateKind.Classification,
        init: {
          choiceSet: {
            settings: { selection: values.cardinality === 'SINGLE_SELECT' ? 'one' : 'many' },
            values: rows.map((value, index) => ({ key: keys[index], value: value.label.trim() })),
          },
        },
      };
    }
    default:
      return undefined;
  }
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Image-upload wiring for the per-type template description editors, keyed by
 * form intent. Templates have no storage bucket while being **created** (the
 * server GCs abandoned uploads → `temporaryLocation: true`); an **edited**
 * template uploads against the ambient holder bucket (`temporaryLocation:
 * false`) — mirrors MUI. Passed in by the callsites that sit under a
 * `StorageConfigContextProvider`; left undefined by read-only / test callers so
 * `useTemplateForms` stays provider-agnostic (no throwing hook deep in a hook
 * used by the public profile page + unit tests).
 */
export type TemplateMarkdownUploadByIntent = {
  create?: MarkdownUploadProps;
  edit?: MarkdownUploadProps;
};

/**
 * References paperclip file-upload for the CG template form (D24). Unlike the markdown upload it is
 * not split by intent: the holder entity (space / innovation pack) already exists, so the resolved
 * `storageConfig.temporaryLocation` is `false` and `useReferenceFileUpload` uploads permanently into
 * the holder bucket for both create and edit — required so the file is propagated to
 * `file_backup_outbox` (issue #10126). Passed in by the provider-wrapped callsites; left undefined by
 * read-only / test callers so `useTemplateForms` stays provider-agnostic.
 */
export type TemplateReferenceUpload = {
  onFileUpload?: (file: File) => Promise<string | null>;
  accept?: string;
  /** Whether an upload through `onFileUpload` has not settled yet. */
  uploading?: boolean;
};

export type UseTemplateFormsArgs = {
  templatesSetId: string | undefined;
  /** The native template library (top-level space or innovation pack) "save as template" captures into (WP-W5A). */
  scopeId?: string;
  createGuidelines?: (values: CommunityGuidelinesTemplateValues) => Promise<void>;
  /** Parent space id — threaded through the Callout template form's `ResponseDefaultsConnector`. */
  spaceId?: string;
  /** Called after a successful create/update so the consumer can refetch / react. */
  onSaved?: () => void;
  /** Markdown image-upload wiring per intent. Optional — see {@link TemplateMarkdownUploadByIntent}. */
  markdownUpload?: TemplateMarkdownUploadByIntent;
  /** References paperclip file-upload (CG template form). Optional — see {@link TemplateReferenceUpload}. */
  referenceUpload?: TemplateReferenceUpload;
};

export type UseTemplateFormsResult = {
  open: boolean;
  intent: 'create' | 'edit';
  type: TemplateType;
  commonValue: TemplateCommonValues;
  commonErrors: TemplateFormErrors;
  onCommonChange: (next: TemplateCommonValues) => void;
  perTypeFormSlot: ReactNode;
  submitting: boolean;
  /** True while a reference file upload has not settled — the dialog withholds Save. */
  uploading: boolean;
  isDirty: boolean;
  onSubmit: () => void;
  onCancel: () => void;
  /** Open the create dialog for a type (blank values). Callout delegates to `openCreateCallout()`. */
  openCreate: (type: TemplateType) => void;
  /** Open the create dialog pre-filled (used by the "save X as a template" flows). Not for callout — use `openCreateCallout`. */
  openCreatePrefilled: (values: TemplateFormValues) => void;
  /**
   * Open the edit dialog for an existing template, pre-filled. `subEntityId` is the id of the per-type
   * sub-entity that has its own update mutation (the CommunityGuidelines id for a CG template; unused otherwise).
   * `tagsetId` is the id of the template profile's `defaultTagset` — required to update tags on save
   * (`UpdateProfileInput` carries tags via a `tagsets: UpdateTagsetInput[]` array, not a top-level field).
   * `cgContext` (CG-only) carries the CG entity's profile id and the original reference id snapshot —
   * needed so add/remove references on save can route to `createReferenceOnProfile` / `deleteReference`
   * (the CG update mutation only updates existing references by id).
   * Not for callout — use `openEditCallout`.
   */
  openEdit: (
    templateId: string,
    values: TemplateFormValues,
    subEntityId?: string,
    tagsetId?: string,
    cgContext?: { profileId: string; originalReferenceIds: string[] },
    /**
     * Space-template only: the captured-structure preview, pre-mapped from the template's own
     * `contentSpace`. Seeded directly (no live-space fetch) because a `contentSpace` id is not a
     * real `Space` and can't be resolved via the `SpaceTemplateContent` query.
     */
    spacePreview?: Extract<TemplateContent, { type: 'space' }>
  ) => void;
  /**
   * Fire the create mutation directly for an arbitrary values object (used by duplicate / import-from-library).
   * Not validated, not wrapped in a transition — the caller owns the spinner. Rejects on failure. Not for callout.
   */
  createInitializedTemplate: (values: TemplateFormValues, scope: string) => Promise<string | undefined>;
  // ── Callout-specific (the callout body lives in a dedicated `useCrdCalloutForm` instance) ──
  /** Open the create dialog for a Callout template, optionally pre-filled (used by Duplicate and "save callout as template"). */
  openCreateCallout: (prefill?: {
    common?: Partial<TemplateCommonValues>;
    body?: Partial<CalloutFormValues>;
    /** The live callout "save as template" captures: the server copies it; the dialog's edits go to the copy's post. */
    sourceId?: string;
  }) => void;
  /**
   * Open the edit dialog for an existing Callout template. `calloutId` is the template's underlying `Callout` id.
   * `tagsetId` is the template profile's `defaultTagset` id — required to update template-level tags on save.
   */
  openEditCallout: (
    templateId: string,
    calloutId: string,
    common: Partial<TemplateCommonValues>,
    body: Partial<CalloutFormValues>,
    tagsetId?: string
  ) => void;
  /** Fire the create-callout-template mutation directly (used by Duplicate / import-from-library). Rejects on failure. */
  submitCalloutCopy: (common: Partial<TemplateCommonValues>, body: Partial<CalloutFormValues>) => Promise<void>;
};

/**
 * Per-type template-form lifecycle (integration layer). Owns the form state, validation, and the
 * create/edit mutations; assembles the `perTypeFormSlot` and hands it to `TemplateFormDialog`.
 *
 * Post / Community Guidelines / Whiteboard / Space carry their values in `TemplateFormValues`; the
 * **Callout** body is large and reuses the live callout-authoring stack, so it lives in a dedicated
 * `useCrdCalloutForm` instance (rendered via `CalloutTemplateForm`). Space edit is profile-only
 * unless the editor selects a source to refresh; CG edit can't add new references via that mutation (existing rows only).
 */
export function useTemplateForms({
  scopeId,
  createGuidelines,
  spaceId,
  onSaved,
  markdownUpload,
  referenceUpload,
}: UseTemplateFormsArgs): UseTemplateFormsResult {
  const { t } = useTranslation('crd-templates');
  const [open, setOpen] = useState(false);
  const [intent, setIntent] = useState<'create' | 'edit'>('create');
  const [editTemplateId, setEditTemplateId] = useState<string | null>(null);
  const [editCalloutId, setEditCalloutId] = useState<string | null>(null);
  const [values, setValues] = useState<TemplateFormValues>(() => emptyValuesFor('post'));
  const [errors, setErrors] = useState<TemplateFormErrors>({});
  const [pristine, setPristine] = useState(true);
  const [submitting, startSubmitting] = useTransition();
  /** The live callout a "save callout as template" dialog captures; null for a callout template made from scratch. */
  const [calloutSourceId, setCalloutSourceId] = useState<string | null>(null);
  /** The template this dialog already captured, so a retry after a failed follow-up write never captures again. */
  const [captured, setCaptured] = useState<{ id: string; body?: string } | null>(null);
  const calloutForm = useCrdCalloutForm();

  // Space-template URL-paste source picker (mirrors legacy MUI `SpaceContentFromSpaceUrlForm`):
  // the user pastes a space URL, clicks "Use this space" → resolve URL → fetch space content →
  // check Update privilege → commit the resolved space id + display details into the form value.
  const [spaceSourceUrl, setSpaceSourceUrl] = useState('');
  const [spaceSourceUrlError, setSpaceSourceUrlError] = useState<string | undefined>(undefined);
  const [spaceSourceResolving, setSpaceSourceResolving] = useState(false);
  const [spaceSourceDisplayName, setSpaceSourceDisplayName] = useState<string | undefined>(undefined);
  const [spaceSourceAvatarUrl, setSpaceSourceAvatarUrl] = useState<string | undefined>(undefined);
  // Read-only preview of the structure that will be captured from the resolved source space
  // (innovation-flow phases, starter callouts, nested subspaces) — mirrors the legacy MUI
  // `TemplateContentSpacePreview`. Populated alongside displayName/avatar whenever a source is
  // resolved (URL paste) or pre-filled (save-a-subspace-as-template).
  const [spaceCapturedStructure, setSpaceCapturedStructure] = useState<
    Extract<TemplateContent, { type: 'space' }> | undefined
  >(undefined);
  const [refreshSource, setRefreshSource] = useState<string>();
  const spaceSourceRequest = useRef(0);

  const client = useApolloClient();
  // A create does not drop the cached lists itself: a tags write may follow it, and a list read started in between
  // would answer without the tags and still be rendered. The lists are dropped once, after the last write.
  const refreshTemplateLists = () => dropCachedTemplateLists(client.cache);
  const [createTemplate, createTemplateState] = useNativeCreateManagedTemplateMutation();
  const [deleteTemplate] = useNativeDeleteManagedTemplateMutation({ update: dropCachedTemplateLists });
  const [updateTemplate] = useNativeUpdateManagedTemplateMutation({
    update(cache, { data }, { variables }) {
      if (variables?.source && data?.updateTemplate) {
        cache.modify({
          id: 'ROOT_QUERY',
          fields: {
            subtree(existing, { storeFieldName, DELETE }) {
              if (!storeFieldName.startsWith('subtree(')) return existing;
              const { root } = JSON.parse(storeFieldName.slice('subtree('.length, -1));
              return root === variables.id ? DELETE : existing;
            },
          },
        });
      }
      // The preview and the edit dialog read the template's own fields cache-first: drop the saved template so their
      // next read asks the server.
      if (variables) cache.evict({ id: cache.identify({ __typename: 'Template', id: variables.id }) });
      dropCachedTemplateLists(cache);
    },
  });
  const [captureTemplate, captureTemplateState] = useSettingsCaptureTemplateMutation();
  const [updateTemplatePost] = useSettingsUpdateTemplatePostMutation();
  const createDraft = useCalloutDocumentDraft();
  const [requestUpload] = useRequestVisualUploadMutation();
  const importOffice = useOfficeDocumentImport();
  const [resolveUrl] = useSettingsSaveAsResolveSourceLazyQuery();
  const notify = useNotification();
  const { t: translate } = useTranslation();
  const unavailable = () => notify(translate(NOT_AVAILABLE_YET_KEY), 'error');
  const report = useReportTemplateFailure();

  const [deleteDraft] = useWhiteboardDeleteDocumentMutation();
  const framingDraft = calloutForm.values.framingWhiteboardDraft;
  const committedCallout = useRef<CalloutFormValues>(undefined);
  const discardFraming = async () => {
    if (framingDraft) await deleteDraft({ variables: { id: framingDraft.whiteboardID } });
    calloutForm.setField('framingWhiteboardDraft', undefined);
    return true;
  };
  const [openFraming, loadingFraming] = useLoadingState(async () => {
    const memo = calloutForm.values.framingChip === 'memo';
    const sourceDocument = memo ? calloutForm.values.editMeta?.memoId : calloutForm.values.editMeta?.whiteboardId;
    const sourceKey = `${calloutForm.values.framingChip}:${sourceDocument ?? ''}`;
    if (framingDraft && sourceKey === framingDraft.sourceKey) {
      const committed = committedCallout.current;
      if (committed?.framingWhiteboardDraft?.whiteboardID === framingDraft.whiteboardID) {
        // The editor can save new content under the same draft ID.
        committedCallout.current = { ...committed, framingWhiteboardDraft: undefined };
      }
      return framingDraft;
    }
    if (!scopeId) return undefined;
    if (framingDraft) await discardFraming();
    const id = await createDraft(
      {
        parent: scopeId,
        docType: memo ? DocType.Richtext : DocType.Excalidraw,
        sourceDocument,
        displayName: calloutForm.values.title.trim() || t(memo ? 'framingKind.memo' : 'framingKind.whiteboard'),
      },
      DocDraftPurpose.TemplateDraft
    );
    const handle = { whiteboardID: id, sourceKey };
    calloutForm.setField('framingWhiteboardDraft', handle);
    return handle;
  });
  const calloutFramingDraft: WhiteboardDraftLifecycle = {
    handle: framingDraft?.sourceKey.startsWith(`${calloutForm.values.framingChip}:`) ? framingDraft : undefined,
    loading: loadingFraming,
    discard: discardFraming,
    materialize: () =>
      openFraming().catch(error => {
        report(error);
        return undefined;
      }),
    consumed: () => calloutForm.setField('framingWhiteboardDraft', undefined),
  };
  const calloutDefaultDraft = useWhiteboardDraft({
    scope: { type: 'templatesSet', id: scopeId },
    handle: calloutForm.values.contributionDefaults.whiteboardDraft,
    onHandleChange: handle =>
      calloutForm.setValues(current => ({
        ...current,
        contributionDefaults: { ...current.contributionDefaults, whiteboardDraft: handle },
      })),
    source: {
      sourceWhiteboardID: calloutForm.values.contributionDefaults.sourceWhiteboardId,
      sourceCalloutID: calloutForm.values.contributionDefaults.sourceCalloutId,
    },
  });

  const commonValue: TemplateCommonValues = {
    name: values.name,
    description: values.description,
    tags: values.tags,
  };
  const onCommonChange = (next: TemplateCommonValues) => {
    setPristine(false);
    setValues(prev => ({ ...prev, ...next }));
  };
  const onPerTypeChange = (next: TemplateFormValues) => {
    setPristine(false);
    setValues(next);
  };

  const resetSpaceSourceState = () => {
    spaceSourceRequest.current++;
    setSpaceSourceUrl('');
    setSpaceSourceUrlError(undefined);
    setSpaceSourceResolving(false);
    setSpaceSourceDisplayName(undefined);
    setSpaceSourceAvatarUrl(undefined);
    setSpaceCapturedStructure(undefined);
    setRefreshSource(undefined);
  };

  const reset = (type: TemplateType, initial?: TemplateFormValues) => {
    setIntent('create');
    setCaptured(null);
    setEditTemplateId(null);
    setEditCalloutId(null);
    setValues(initial ?? emptyValuesFor(type));
    setErrors({});
    setPristine(true);
    resetSpaceSourceState();
    setOpen(true);
  };
  const openEdit = (
    templateId: string,
    initial: TemplateFormValues,
    _subEntityId?: string,
    _tagsetId?: string,
    _cgContext?: { profileId: string; originalReferenceIds: string[] },
    spacePreview?: Extract<TemplateContent, { type: 'space' }>
  ) => {
    setIntent('edit');
    setCaptured(null);
    setEditTemplateId(templateId);
    setEditCalloutId(null);
    setValues(initial);
    setErrors({});
    setPristine(true);
    resetSpaceSourceState();
    if (initial.type === 'space') {
      // Seed the captured-structure preview from the template's own contentSpace — no live-space
      // fetch (the back-fill effect only runs when `sourceSpaceId` is a real space, e.g. after the
      // user re-selects a source via the URL picker).
      if (spacePreview) setSpaceCapturedStructure(spacePreview);
    }
    setOpen(true);
  };
  const openCreateCallout: UseTemplateFormsResult['openCreateCallout'] = prefill => {
    setIntent('create');
    setEditTemplateId(null);
    setEditCalloutId(null);
    setCalloutSourceId(prefill?.sourceId ?? null);
    setCaptured(null);
    setValues({ ...emptyValuesFor('callout'), ...prefill?.common });
    if (prefill?.body) calloutForm.prefill(prefill.body);
    else calloutForm.reset();
    setErrors({});
    setPristine(true);
    resetSpaceSourceState();
    setOpen(true);
  };
  const openEditCallout: UseTemplateFormsResult['openEditCallout'] = (
    templateId,
    calloutId,
    common,
    body,
    _tagsetId
  ) => {
    setIntent('edit');
    setEditTemplateId(templateId);
    setEditCalloutId(calloutId);
    setValues({ ...emptyValuesFor('callout'), ...common });
    calloutForm.prefill(body);
    setErrors({});
    setPristine(true);
    resetSpaceSourceState();
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setCaptured(null);
    setErrors({});
    resetSpaceSourceState();
  };
  // Cancelling is busy until it settles, so Save cannot race the deletion of a started drawing's template.
  const [cancel, cancelling] = useLoadingState(() =>
    Promise.all([calloutFramingDraft.discard(), calloutDefaultDraft.discard()])
      .then(async discarded => {
        if (!discarded.every(Boolean)) return;
        if (values.type === 'whiteboard' && captured?.body) await deleteTemplate({ variables: { id: captured.id } });
        close();
      })
      .catch(report)
  );

  const setSourceDetails = (details: Awaited<ReturnType<typeof loadLiveTemplateSource>>) => {
    if (!details) return;
    setSpaceSourceDisplayName(details.displayName);
    setSpaceSourceAvatarUrl(details.avatarUrl);
    setSpaceCapturedStructure(details.structure);
  };

  const onSpaceUrlChange = (next: string) => {
    setSpaceSourceUrl(next);
    if (spaceSourceUrlError) setSpaceSourceUrlError(undefined);
  };
  const onUseSpaceUrl = async () => {
    setSpaceSourceUrlError(undefined);
    const trimmed = spaceSourceUrl.trim();
    if (!trimmed) {
      setSpaceSourceUrlError(t('form.space.urlLoader.errors.required'));
      return;
    }
    const request = ++spaceSourceRequest.current;
    setSpaceSourceResolving(true);
    try {
      const { data, error } = await resolveUrl({ variables: { url: trimmed } });
      if (spaceSourceRequest.current !== request) return;
      if (error) {
        setSpaceSourceUrlError(error.message);
        return;
      }
      const result = data?.resolve;
      if (result?.state !== 'OK' || result.remainder.length || result.node?.entityType !== 'space') {
        setSpaceSourceUrlError(t('form.space.urlLoader.errors.invalidUrl'));
        return;
      }
      const resolvedSpaceId = result.node.id;
      const details = await loadLiveTemplateSource(client, resolvedSpaceId);
      if (spaceSourceRequest.current !== request) return;
      if (!details?.canSaveAsTemplate) {
        setSpaceSourceUrlError(t('form.space.urlLoader.errors.noRights'));
        return;
      }
      setSourceDetails(details);
      setValues(prev => (prev.type === 'space' ? { ...prev, sourceSpaceId: resolvedSpaceId } : prev));
      setRefreshSource(resolvedSpaceId);
      setPristine(false);
      setSpaceSourceUrl('');
    } catch (cause) {
      if (spaceSourceRequest.current === request) report(cause);
    } finally {
      if (spaceSourceRequest.current === request) setSpaceSourceResolving(false);
    }
  };

  const editingSpaceSourceSpaceId = values.type === 'space' ? values.sourceSpaceId : undefined;
  useEffect(() => {
    if (!open || !editingSpaceSourceSpaceId || spaceSourceDisplayName !== undefined) return;
    let cancelled = false;
    void loadLiveTemplateSource(client, editingSpaceSourceSpaceId)
      .then(details => {
        if (!cancelled) setSourceDetails(details);
      })
      .catch(cause => {
        if (!cancelled) report(cause);
      });
    return () => {
      cancelled = true;
    };
  }, [open, editingSpaceSourceSpaceId, spaceSourceDisplayName, client]);

  const applyCalloutEdits = async (body: string | undefined, scope?: string) => {
    const values = calloutForm.values;
    const capturedValues = committedCallout.current ?? calloutForm.initialValues;
    const { edit, unsaved } = scope
      ? {
          edit: await capturedTemplatePostUpdate(values, capturedValues, {
            gallery: file => uploadNativeFileId(requestUpload, { owner: scope, destination: 'attachment' }, file),
            office: file => importOffice(scope, file, undefined, DocDraftPurpose.TemplateDraft),
          }),
          unsaved: capturedTemplateUnsaved(values, capturedValues),
        }
      : calloutEditsToPostUpdate(values, calloutForm.initialValues);
    if (Object.keys(edit).length > 0) {
      if (!body) throw new Error('The template has no body post');
      await updateTemplatePost({ variables: { id: body, ...edit } });
    }
    if (scope) committedCallout.current = values;
    if (unsaved.length > 0) {
      notify(intent === 'create' ? t('saveAs.calloutEditsNotSaved') : translate(NOT_AVAILABLE_YET_KEY), 'warning');
    }
  };

  /**
   * "Save as template" (WP-W5A): createTemplate(scope, kind, source) — the server captures the live space, subspace or
   * callout by id. The template's tags and a callout's dialog edits follow on the captured template. If one of them fails
   * the dialog stays open on that template, and Save retries only the follow-up writes, never a second capture.
   */
  const submitCapture = async (current: TemplateFormValues, scope: string, source: string) => {
    let target = captured;
    if (!target) {
      const space = current.type === 'space';
      const { data } = await captureTemplate({
        variables: {
          scope,
          kind: space ? TemplateKind.Space : TemplateKind.Post,
          source,
          recursive: space ? current.recursive : true,
          about: { displayName: current.name, description: current.description },
        },
      });
      if (!data) throw new Error('createTemplate returned no result');
      const { node, omissions } = data.createTemplate;
      target = { id: node.id, body: 'body' in node ? node.body?.id : undefined };
      committedCallout.current = undefined;
      setCaptured(target);
      if (omissions.length > 0) notify(t('saveAs.omitted', { count: omissions.length }), 'warning');
    }
    if (current.tags.length > 0) await updateTemplate({ variables: { id: target.id, tags: current.tags } });
    if (current.type === 'callout') {
      await applyCalloutEdits(target.body, scope);
      if (framingDraft) await discardFraming();
    }
  };

  /**
   * A collaboration tool template made from scratch: createTemplate(scope, POST, blueprint) writes the body post the
   * form describes. A template's post adopts no draft, and no blueprint carries the post's tags, references or gallery
   * images: a drawing, memo or office file the dialog holds and those three follow as the edits of a captured template
   * do. If a follow-up write fails the dialog stays open, and Save retries it without a second create.
   */
  const submitCalloutFromScratch = async (current: TemplateFormValues, scope: string) => {
    let target = captured;
    if (!target) {
      const form: CalloutFormValues = {
        ...calloutForm.values,
        framingWhiteboardDraft: undefined,
        collaboraUploadFile: null,
        // No blueprint carries a whiteboard default: a draft or a picked template follows as an edit of the created post.
        contributionDefaults: omit(calloutForm.values.contributionDefaults, 'whiteboardDraft', 'sourceWhiteboardId'),
      };
      const { input } = mapFormToCalloutCreationInput(form, {
        visibility: CalloutVisibility.Draft,
        whiteboardFallbackDisplayName: current.name,
        collaboraFallbackDisplayName: current.name,
      });
      const { blueprint, unsupported } = calloutBlueprint(input);
      if (unsupported.length > 0) {
        unavailable();
        return false;
      }
      const { data } = await createTemplate({
        variables: {
          scope,
          kind: TemplateKind.Post,
          blueprint,
          about: { displayName: current.name, description: current.description },
        },
      });
      const node = data?.createTemplate.node;
      if (!node || !('body' in node) || !node.body) throw new Error('The template has no body post');
      target = { id: node.id, body: node.body.id };
      committedCallout.current = { ...form, tags: [], referenceRows: [], mediaGalleryVisuals: [] };
      setCaptured(target);
    }
    if (current.tags.length > 0) await updateTemplate({ variables: { id: target.id, tags: current.tags } });
    await applyCalloutEdits(target.body, scope);
    if (framingDraft) await discardFraming();
    return true;
  };

  const createInitializedTemplate = async (current: TemplateFormValues, scope: string) => {
    const input = nativeTemplateInit(current);
    if (!input) return undefined;
    const { data } = await createTemplate({
      variables: {
        ...input,
        scope,
        about: { displayName: current.name, description: current.description },
      },
    });
    if (!data) throw new Error('createTemplate returned no result');
    return data.createTemplate.node.id;
  };

  const submitEdit = async (current: TemplateFormValues, id: string) => {
    const input = nativeTemplateInit(current);
    const source = current.type === 'space' && current.sourceSpaceId === refreshSource ? refreshSource : undefined;
    const { data } = await updateTemplate({
      variables: {
        id,
        about: { displayName: current.name, description: current.description },
        tags: current.tags,
        init: input?.init,
        ...(source && current.type === 'space' ? { source, recursive: current.recursive } : {}),
      },
    });
    const omissions = data?.updateTemplate.omissions ?? [];
    if (omissions.length > 0) notify(t('saveAs.omitted', { count: omissions.length }), 'warning');
    if (current.type === 'callout') await applyCalloutEdits(editCalloutId ?? undefined);
  };

  const materializeWhiteboard = async () => {
    if (captured?.body) return captured;
    if (values.type !== 'whiteboard' || !scopeId) return;
    const about = { displayName: values.name, description: values.description };
    const base = { scope: scopeId, kind: TemplateKind.Document, about };
    try {
      const result = values.sourceWhiteboardId
        ? await captureTemplate({ variables: { ...base, source: values.sourceWhiteboardId, recursive: true } })
        : await createTemplate({ variables: { ...base, init: { document: { docType: DocType.Excalidraw } } } });
      const node = result.data?.createTemplate.node;
      if (!node || !('body' in node) || !node.body) throw new Error('The template has no Whiteboard');
      const target = { id: node.id, body: node.body.id };
      setCaptured(target);
      setEditTemplateId(node.id);
      setIntent('edit');
      setPristine(false);
      return target;
    } catch (error) {
      report(error);
    }
  };

  const onSubmit = () => {
    const captureSource =
      intent !== 'create'
        ? undefined
        : values.type === 'space'
          ? values.sourceSpaceId
          : values.type === 'callout'
            ? (calloutSourceId ?? undefined)
            : undefined;
    const capturing = intent === 'create' && (values.type === 'space' || captureSource !== undefined);
    if (intent === 'create' && !scopeId) {
      report(new Error('No template library to save the template into'));
      return;
    }
    const errs: TemplateFormErrors = {};
    if (!values.name.trim()) errs.name = t('form.common.nameRequired');
    // Description is mandatory for every template type — mirrors the legacy MUI `TemplateFormBase`,
    // where `profile.description` is a required field across all template forms.
    if (!values.description.trim()) errs.description = t('form.common.descriptionRequired');
    if (values.type === 'communityGuidelines' && !values.title.trim())
      errs.title = t('form.communityGuidelines.titleRequired');
    // A source space is only required when CREATING a space template (the structure must be captured
    // from somewhere). Editing is profile-only by default; re-capture is opt-in via the URL picker.
    if (intent === 'create' && values.type === 'space' && !values.sourceSpaceId)
      errs.sourceSpaceId = t('form.space.sourceRequired');
    // Classification value-set client-side checks (FR-002a bound, FR-002c explicit-id
    // collisions rejected rather than silently suffixed) — the server remains authoritative;
    // this only gives faster feedback ahead of the round trip.
    if (values.type === 'classification') {
      const nonEmpty = values.values.filter(v => v.label.trim().length > 0);
      if (nonEmpty.length === 0) errs.values = t('form.classification.valuesRequired');
      else if (nonEmpty.length > 50) errs.values = t('form.classification.tooManyValues');
      const idCounts = new Map<string, number>();
      for (const row of values.values) {
        const id = row.id?.trim();
        if (!id) continue;
        idCounts.set(id, (idCounts.get(id) ?? 0) + 1);
      }
      values.values.forEach((row, index) => {
        const id = row.id?.trim();
        if (id && (idCounts.get(id) ?? 0) > 1) {
          errs[`values.${index}.id`] = t('form.classification.valueIdCollision');
        }
      });
    }
    setErrors(errs);
    const calloutErrors = values.type === 'callout' && intent === 'create' ? calloutForm.validate() : {};
    if (Object.keys(errs).length > 0 || Object.keys(calloutErrors).length > 0) return;
    const current = values;
    const editId = editTemplateId;
    startSubmitting(async () => {
      try {
        if (intent === 'edit' && editId) {
          await submitEdit(current, editId);
        } else if (capturing && scopeId && captureSource) {
          await submitCapture(current, scopeId, captureSource);
        } else if (current.type === 'communityGuidelines' && createGuidelines) {
          await createGuidelines(current);
        } else if (current.type === 'whiteboard') {
          const target = await materializeWhiteboard();
          if (!target) return;
          if (current.tags.length) await updateTemplate({ variables: { id: target.id, tags: current.tags } });
        } else if (current.type === 'callout' && scopeId) {
          if (!(await submitCalloutFromScratch(current, scopeId))) return;
        } else if (scopeId) {
          const id = captured?.id ?? (await createInitializedTemplate(current, scopeId));
          if (!id) {
            unavailable();
            return;
          }
          setCaptured({ id });
          if (current.tags.length) await updateTemplate({ variables: { id, tags: current.tags } });
        }
        calloutFramingDraft.consumed();
        calloutDefaultDraft.consumed();
        close();
        onSaved?.();
      } catch (cause) {
        report(cause);
      } finally {
        refreshTemplateLists();
      }
    });
  };

  // Pick the upload wiring for the current intent (create → temporary bucket,
  // edit → holder bucket). `{}` when the callsite is provider-less (read-only
  // listing / tests) so the editor simply renders without the upload affordance.
  const markdownUploadProps: MarkdownUploadProps = markdownUpload?.[intent] ?? {};

  const writingTemplate = submitting || cancelling || !!createTemplateState?.loading || !!captureTemplateState?.loading;
  let perTypeFormSlot: ReactNode = null;
  switch (values.type) {
    case 'classification':
      perTypeFormSlot = <ClassificationTemplateForm value={values} errors={errors} onChange={onPerTypeChange} />;
      break;
    case 'post':
      perTypeFormSlot = (
        <PostTemplateForm value={values} errors={errors} onChange={onPerTypeChange} {...markdownUploadProps} />
      );
      break;
    case 'communityGuidelines':
      perTypeFormSlot = (
        <CommunityGuidelinesTemplateForm
          value={values}
          errors={errors}
          onChange={onPerTypeChange}
          onReferenceFileUpload={referenceUpload?.onFileUpload}
          referenceUploadAccept={referenceUpload?.accept}
          disabled={submitting}
          {...markdownUploadProps}
        />
      );
      break;
    case 'whiteboard':
      perTypeFormSlot = (
        <WhiteboardTemplateFormConnector
          value={values}
          editableWhiteboardId={intent === 'edit' ? (captured?.body ?? values.sourceWhiteboardId) : undefined}
          onMaterialize={
            intent === 'create'
              ? async () => {
                  const target = await materializeWhiteboard();
                  refreshTemplateLists();
                  return Boolean(target);
                }
              : undefined
          }
          disabled={writingTemplate || !values.name.trim() || !values.description.trim()}
        />
      );
      break;
    case 'space':
      perTypeFormSlot = (
        <SpaceTemplateForm
          value={values}
          errors={errors}
          onChange={onPerTypeChange}
          url={spaceSourceUrl}
          onUrlChange={onSpaceUrlChange}
          onUseUrl={() => void onUseSpaceUrl()}
          urlResolving={spaceSourceResolving}
          urlError={spaceSourceUrlError}
          sourceDisplayName={spaceSourceDisplayName}
          sourceAvatarUrl={spaceSourceAvatarUrl}
          // Only show the captured-structure preview when there's a source to preview: a selected
          // source (create/URL flow) or an edit (seeded from the template's own content). Otherwise a
          // stale preview could linger after the user clicks "Select another".
          capturedStructure={intent === 'edit' || values.sourceSpaceId ? spaceCapturedStructure : undefined}
        />
      );
      break;
    case 'callout':
      perTypeFormSlot = (
        <CalloutTemplateForm
          form={calloutForm}
          framingWhiteboardDraft={calloutFramingDraft}
          defaultWhiteboardDraft={calloutDefaultDraft}
          spaceId={spaceId}
          disabled={submitting || calloutFramingDraft.loading || calloutDefaultDraft.loading}
          editMode={intent === 'edit'}
          onReferenceFileUpload={referenceUpload?.onFileUpload}
          referenceUploadAccept={referenceUpload?.accept}
          {...markdownUploadProps}
        />
      );
      break;
  }

  return {
    open,
    intent,
    type: values.type,
    commonValue,
    commonErrors: errors,
    onCommonChange,
    perTypeFormSlot,
    submitting: writingTemplate || calloutFramingDraft.loading || calloutDefaultDraft.loading,
    uploading: referenceUpload?.uploading ?? false,
    isDirty: !pristine || (values.type === 'callout' && calloutForm.dirty),
    onSubmit,
    onCancel: () => void cancel(),
    openCreate: type => (type === 'callout' ? openCreateCallout() : reset(type)),
    openCreatePrefilled: initial => reset(initial.type, initial),
    openEdit,
    createInitializedTemplate,
    openCreateCallout,
    openEditCallout,
    submitCalloutCopy: async () => {
      unavailable();
    },
  };
}
