/**
 * CalloutFormConnector — create / edit callout form integration layer.
 *
 * Owns the data + side-effect glue between the presentational `AddPostModal` (CRD) and
 * the GraphQL mutations. In `mode="create"` it wires `useCalloutCreation`; in `mode="edit"`
 * it prefills the form from the page's native callout (`mapCalloutModelToEditFormValues`) and saves through the
 * callout post's native writes (updatePost, links, selection references, poll options, gallery files).
 *
 * Composes these sibling connectors:
 *   - `FramingEditorConnector`    — framing-specific editors (text/whiteboard/link/poll/memo/media)
 *   - `ResponseDefaultsConnector` — response-type defaults dialog (Posts / Memos / Whiteboards)
 *   - `TemplateImportConnector`   — "Find template" MUI dialog (rendered outside `.crd-root`)
 *
 * The form state lives in `useCrdCalloutForm`; `calloutFormMapper` builds the create/update
 * payloads. Dirty tracking drives the `DiscardChangesDialog` + `useBeforeUnloadGuard`.
 */
import { ApolloError } from '@apollo/client';
import { isEqual } from 'lodash-es';
import { Columns3, Hash } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CalloutFramingType,
  CalloutVisibility,
  LicenseEntitlementType,
  PollStatus,
} from '@/core/apollo/generated/graphql-schema';
import {
  useCalloutFormSummaryQuery,
  useCalloutSetPollStatusMutation,
  useCalloutSetReferencesMutation,
  useSettingsUpdateTemplatePostMutation,
  useSpaceSettingsDeleteLinkMutation,
  useSpaceSettingsUpsertLinkMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { error as logError } from '@/core/logging/sentry/log';
import { LONG_MARKDOWN_TEXT_LENGTH, SMALL_TEXT_LENGTH } from '@/core/ui/forms/field-length.constants';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { TaskColumnsDraftDialog } from '@/crd/components/callout/task-board/TaskColumnsDraftDialog';
import { isTaskBoardEnabled } from '@/crd/components/callout/task-board/taskBoard';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { DiscardChangesDialog } from '@/crd/components/dialogs/DiscardChangesDialog';
import type { ContributorMapPin } from '@/crd/components/map/ContributorMap';
import { AddPostModal } from '@/crd/forms/callout/AddPostModal';
import { AllowCommentsField } from '@/crd/forms/callout/AllowCommentsField';
import type { DocumentImportError } from '@/crd/forms/callout/DocumentImportZone';
import { type DisabledChipMap, type FramingChipId, FramingChipStrip } from '@/crd/forms/callout/FramingChipStrip';
import { ResponsePanel } from '@/crd/forms/callout/ResponsePanel';
import { type DisabledResponseChipMap, ResponseTypeChipStrip } from '@/crd/forms/callout/ResponseTypeChipStrip';
import { MarkdownEditor } from '@/crd/forms/markdown/MarkdownEditor';
import { ReferencesEditor } from '@/crd/forms/references/ReferencesEditor';
import { TagsInput } from '@/crd/forms/tags-input';
import { ensureHttps } from '@/crd/lib/ensureHttps';
import { Button } from '@/crd/primitives/button';
import { Label } from '@/crd/primitives/label';
import { Switch } from '@/crd/primitives/switch';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import {
  COLLABORA_IMPORT_ACCEPT_ATTR,
  COLLABORA_IMPORT_EXTENSIONS_P1,
  COLLABORA_IMPORT_MAX_BYTES,
} from '@/domain/collaboration/calloutContributions/collaboraDocument/collaboraImportFormats';
import { deriveCollaboraImportErrorMessage } from '@/domain/collaboration/calloutContributions/collaboraDocument/deriveCollaboraImportErrorMessage';
import { filenameWithoutExtension } from '@/domain/collaboration/calloutContributions/collaboraDocument/filenameWithoutExtension';
import { useRenameCollaboraDocument } from '@/domain/collaboration/calloutContributions/collaboraDocument/useRenameCollaboraDocument';
import { validateCollaboraImportFile } from '@/domain/collaboration/calloutContributions/collaboraDocument/validateCollaboraImportFile';
import { buildFlowStateClassificationTagsets } from '@/domain/collaboration/calloutsSet/Classification/ClassificationTagset.utils';
import { calloutBlueprint } from '@/domain/collaboration/calloutsSet/useCalloutCreation/calloutBlueprint';
import {
  type CalloutTemplateCopy,
  useCalloutCreation,
} from '@/domain/collaboration/calloutsSet/useCalloutCreation/useCalloutCreation';
import useUploadMediaGalleryVisuals from '@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals';
import { usePollOptionManagement } from '@/domain/collaboration/poll/hooks/usePollOptionManagement';
import { postFraming } from '@/domain/collaboration/post/postFraming';
import { useWhiteboardDraft } from '@/domain/collaboration/whiteboard/WhiteboardDraft/useWhiteboardDraft';
import { useSpace } from '@/domain/space/context/useSpace';
import { useSubSpace } from '@/domain/space/hooks/useSubSpace';
import {
  StorageConfigContextProvider,
  useStorageConfigContext,
} from '@/domain/storage/StorageBucket/StorageConfigContext';
import { useMarkdownEditorIntegration } from '@/main/crdPages/markdown/useMarkdownEditorIntegration';
import { applyPollOptionDiff, diffPollOptions } from '@/main/crdPages/space/hooks/useCrdCalloutPollOptionDiff';
import { calloutEditsToPostUpdate } from '@/main/crdPages/templates/calloutTemplateEdits';
import { useLoadCalloutTemplateFormValues } from '@/main/crdPages/templates/loadCalloutTemplateFormValues';
import { useReferenceFileUpload } from '@/main/crdPages/utils/useReferenceFileUpload';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { useBeforeUnloadGuard } from '../hooks/useBeforeUnloadGuard';
import {
  type CalloutFormValues,
  formQuestionErrors,
  referenceRowErrors,
  useCrdCalloutForm,
} from '../hooks/useCrdCalloutForm';
import { useCrdSpaceContributors } from '../hooks/useCrdSpaceContributors';
import {
  formDefinitionChanged,
  formHeaderFromServer,
  formQuestionsFromServer,
  formSettingsFromServer,
} from './calloutFormDefinitionMapper';
import { mapFormToCalloutCreationInput } from './calloutFormMapper';
import {
  type CrdCalloutRestrictions,
  clampFormValuesToRestrictions,
  restrictionsForPickedTemplate,
} from './calloutRestrictions';
import { calloutSelectionWrites } from './calloutSelectionWrites';
import { healContributorCollection } from './contributorCollectionMapper';
import { mapCalloutModelToEditFormValues } from './dataMappers/mapCalloutDetailsToFormValues';
import { type FormEditContext, FramingEditorConnector } from './FramingEditorConnector';
import { ResponseDefaultsConnector } from './ResponseDefaultsConnector';
import { TemplateImportConnector } from './TemplateImportConnector';
import { useAccountSpaceCandidates } from './useAccountSpaceCandidates';
import { useCalloutFormDefinitionSave } from './useCalloutFormDefinitionSave';
import { omitIneligibleIds, useSelectionCandidates } from './useSelectionCandidates';

/**
 * The full create-mode framing chip set, in display order. `contributors`,
 * `spaces` and `form` are included here but admin-gated by the connector before
 * being passed to `FramingChipStrip`; a non-admin gets every chip except those.
 */
const DEFAULT_FRAMING_CHIPS: FramingChipId[] = [
  'whiteboard',
  'memo',
  'document',
  'cta',
  'image',
  'poll',
  'contributors',
  'spaces',
  'form',
];

/**
 * Admin-only framing chips (`contributors`, `spaces` and `form`).
 * They are offered only to space admins (`permissions.canUpdate`) and only in a
 * collaboration context — never a VC knowledge base, which passes its own
 * `allowedFramingChips`. Filtered out of the default allow-list for non-admins.
 */
const ADMIN_ONLY_FRAMING_CHIPS: FramingChipId[] = ['contributors', 'spaces', 'form'];

/** Framing kinds that cannot be cleared once the callout exists (a Form's responses would be lost). */
const FIXED_KIND_FRAMING_CHIPS: FramingChipId[] = ['form'];

/** The title counter stays hidden until the value gets this close to `SMALL_TEXT_LENGTH`. */
const TITLE_COUNTER_THRESHOLD = SMALL_TEXT_LENGTH - 10;

// The queries that render a saved callout: the space tree and the space page post.
const EDIT_REFETCH = ['SpaceTree', 'SpaceStageFeed', 'SpacePageWithPost', 'PostDetail', 'SpaceContributorCards'];

// Edited fields saveEdit writes beside the updatePost edit (poll options, gallery, selection, form definition, links).
const WRITTEN_BESIDE_POST = new Set<keyof CalloutFormValues>([
  'pollOptions',
  'mediaGalleryVisuals',
  'selectionMode',
  'selectedIds',
  'formTitle',
  'formDescription',
  'formQuestions',
  'formSettings',
  'referenceRows',
  'editMeta',
]);

type CalloutFormConnectorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: 'create' | 'edit';
  calloutId?: string;
  calloutsSetId?: string;
  /**
   * Edit-mode only: the rich callout from the parent. Threaded through to
   * `FramingEditorConnector` so the whiteboard "Open" button (T048) can launch
   * the collaborative `CrdWhiteboardView` against the actual server whiteboard;
   * the edit form also prefills from it.
   */
  editCallout?: CalloutDetailsModelExtended;
  storedSelection?: { ids: string[]; unavailableIds: ReadonlySet<string> };
  selectionReadError?: string;
  /**
   * Display name of the innovation-flow state to attach the new callout to. When set,
   * the callout is classified into that flow state so it appears under the active phase
   * tab. When undefined the callout is created without a phase classification (legacy /
   * single-phase callouts sets). Create mode only.
   */
  activeFlowStateName?: string;
  /**
   * Create mode only: the active flow state's configured default callout template id
   * (`flowStateForNewCallouts.defaultCalloutTemplate.id`). When set, the form auto-prefills
   * from that template once per dialog-open (FR-086 / spec 042 Session 2026-05-20). A manual
   * "Find Template" pick or user edit afterwards is preserved — the auto-load runs once.
   */
  defaultTemplateId?: string;
  onFindTemplate?: () => void;
  /**
   * Optional feature restrictions for the create flow (e.g. a Virtual
   * Contributor's knowledge base: None-only framing, Posts/Links responses, no
   * comments, no rich media). Omitted ⇒ full feature set (no change).
   */
  restrictions?: CrdCalloutRestrictions;
};

/**
 * Outer wrapper: scopes CREATE-mode uploads to the SPACE bucket.
 *
 * In create mode the callout has no storage yet, so markdown-image + reference uploads go to the space. We mount the
 * space-scoped `StorageConfigContextProvider` here — once — so the five callout-list call sites don't each repeat it. `skip={!open}` means the auth-gated `space.profile` query
 * only fires when a create-capable member actually opens the dialog: it is never requested on a plain space
 * page load (anonymous visitors / non-members on private spaces would fail that field — see
 * `SpaceStorageConfig`'s `@include(if: $includeSpaceProfile)`).
 *
 * `useUrlResolver().spaceId` resolves the current Space *or* Subspace id (whichever the URL points at), so
 * this is correct at every level. EDIT mode is already wrapped by `CalloutEditConnector`
 * (`locationType="callout"`) and needs no space scope, so we render the inner connector directly.
 */
export function CalloutFormConnector(props: CalloutFormConnectorProps) {
  const { spaceId } = useUrlResolver();
  if (props.mode !== 'edit' && spaceId) {
    return (
      <StorageConfigContextProvider locationType="space" spaceId={spaceId} skip={!props.open}>
        <CalloutFormConnectorInner {...props} />
      </StorageConfigContextProvider>
    );
  }
  return <CalloutFormConnectorInner {...props} />;
}

function CalloutFormConnectorInner({
  open,
  onOpenChange,
  mode = 'create',
  calloutId,
  calloutsSetId,
  editCallout,
  storedSelection,
  selectionReadError,
  activeFlowStateName,
  defaultTemplateId,
  onFindTemplate,
  restrictions,
}: CalloutFormConnectorProps) {
  const { t } = useTranslation(['crd-space', 'crd-common']);
  const { t: tTaskBoard } = useTranslation('crd-taskBoard');

  // Restriction-driven create-mode defaults: any comment toggle that is hidden
  // must still submit `false`, so seed the empty form accordingly.
  const restrictionOverrides =
    mode === 'create'
      ? {
          ...(restrictions?.disableFramingComments ? { framingCommentsEnabled: false } : {}),
          ...(restrictions?.disableContributionComments ? { contributionCommentsEnabled: false } : {}),
        }
      : undefined;
  const form = useCrdCalloutForm(restrictionOverrides);

  // Space context — `permissions.canUpdate` is the space-admin signal that gates
  // the contributors framing chip; `entitlements` gates the office-documents chip
  // (read further below). `spaceContextLoading` is the entitlements query flag.
  const { space, entitlements, permissions, loading: spaceContextLoading } = useSpace();
  const { spaceId, parentSpaceId } = useUrlResolver();
  const { subspace, permissions: subspacePermissions, loading: subspaceContextLoading } = useSubSpace();

  // The "Contributors" (008) and "Subspaces" (013) framing chips are admin-only
  // (FR-004a) and offered only in space/community (collaboration) callout contexts
  // — never a VC knowledge base (FR-004d/FR-004f). The VC-KB flow passes
  // `restrictions.allowedFramingChips = []` (None-only), so it never lists them;
  // any other explicit `allowedFramingChips` likewise opts in deliberately. For the
  // default collaboration flow we build the allow-list explicitly so the two admin
  // chips are gated to space admins instead of shown to everyone. Neither chip is
  // level-restricted — both appear on L0 and L1 collaboration spaces (a Subspaces
  // callout on an L1 lists that space's subspaces); only auto-provisioning is
  // L0-only (server-side, FR-004e).
  // Admin-ness is derived for the level the callout is created on: on a subspace
  // page the space context is the level-zero space, whose UPDATE privilege says
  // nothing about the subspace admin, so the subspace's own privilege decides.
  const isSpaceAdmin = subspace.id ? subspacePermissions.canUpdate : permissions.canUpdate;
  // Both permission contexts start at `canUpdate: false` and flip when their query resolves, so the
  // admin-gated allow-list is only trustworthy once they have loaded. The subspace context stays
  // in its loading default on a level-zero page (it has no subspace to load), so it counts only
  // when the route actually resolves to a subspace (it has a parent space).
  const permissionsLoaded = !spaceContextLoading && !(parentSpaceId && subspaceContextLoading);
  const framingAllowList: FramingChipId[] | undefined = (() => {
    if (mode !== 'create') return undefined; // edit mode: never hide an existing type
    if (restrictions?.allowedFramingChips) return restrictions.allowedFramingChips;
    // Default collaboration flow: all chips, with the admin-only chips gated.
    return isSpaceAdmin
      ? DEFAULT_FRAMING_CHIPS
      : DEFAULT_FRAMING_CHIPS.filter(chip => !ADMIN_ONLY_FRAMING_CHIPS.includes(chip));
  })();
  // A picked or default template is clamped to what this viewer is offered, so a
  // non-admin never receives an admin-only framing (a Form) from a template.
  const pickedTemplateRestrictions = restrictionsForPickedTemplate(restrictions, framingAllowList);
  const hideFramingZone = mode === 'create' && Array.isArray(framingAllowList) && framingAllowList.length === 0;
  const responseAllowList = mode === 'create' ? restrictions?.allowedResponseChips : undefined;
  // Comment-visibility and rich-media restrictions are create-only too — in edit
  // mode an existing callout keeps its full controls regardless of `restrictions`.
  const showFramingComments = mode !== 'create' || !restrictions?.disableFramingComments;
  const showContributionComments = mode !== 'create' || !restrictions?.disableContributionComments;
  const disableRichMedia = mode === 'create' && Boolean(restrictions?.disableRichMedia);
  const { values, errors, setField, setValues, validate, reset: resetForm, prefill: prefillForm, dirty } = form;
  // Keys the row editors that upload files, so replacing or resetting the form content remounts them
  // and their unmount discards uploads still running for the replaced content.
  const [contentGeneration, setContentGeneration] = useState(0);
  const prefill = (data: Partial<CalloutFormValues>) => {
    prefillForm(data);
    setContentGeneration(generation => generation + 1);
  };
  const reset = () => {
    resetForm();
    setContentGeneration(generation => generation + 1);
  };

  const framingWhiteboardDraft = useWhiteboardDraft({
    scope: { type: 'calloutsSet', id: calloutsSetId },
    handle: values.framingWhiteboardDraft,
    onHandleChange: handle => setField('framingWhiteboardDraft', handle),
    source: { sourceWhiteboardID: values.editMeta?.whiteboardId },
  });
  const defaultWhiteboardDraft = useWhiteboardDraft({
    scope: { type: 'calloutsSet', id: calloutsSetId },
    handle: values.contributionDefaults.whiteboardDraft,
    onHandleChange: handle =>
      setValues(current => ({
        ...current,
        contributionDefaults: { ...current.contributionDefaults, whiteboardDraft: handle },
      })),
    source: {
      sourceWhiteboardID: values.contributionDefaults.sourceWhiteboardId,
      sourceCalloutID: values.contributionDefaults.sourceCalloutId,
    },
  });

  // Contributor selection uses the top-level community roster at every depth (legacy feature 025).
  const isContributorsChip = values.framingChip === 'contributors';
  const isSpacesChip = values.framingChip === 'spaces';
  const contributorSpaceId = space.levelZeroSpaceId;
  const {
    candidates: contributorCandidates,
    loading: contributorCandidatesLoading,
    error: contributorCandidatesError,
    resolveChips: resolveContributorChips,
    refetch: refetchContributorCandidates,
  } = useSelectionCandidates({
    spaceId: contributorSpaceId,
    // contributorTypes governs what the PICKER displays (FR-005); eligibility
    // checking inside useSelectionCandidates uses all types (FR-011).
    contributorTypes: values.contributorCollection.types,
    skip: !open || !isContributorsChip,
  });

  // An empty roster may mean the query has not answered. Only then keep unknown chips neutral
  // and avoid stripping unresolved picks from a new post.
  const contributorCandidatesUnresolved =
    contributorCandidatesLoading || !contributorSpaceId || Boolean(contributorCandidatesError);

  // L172 uses the canonical host and its own UPDATE verdict, including delegated subspace admins.
  const canReadSpaceCandidates =
    !!spaceId &&
    (subspace.id === spaceId ? subspacePermissions.canUpdate : space.id === spaceId && permissions.canUpdate);
  const accountSpaceCandidates = useAccountSpaceCandidates({
    hostSpaceId: spaceId,
    skip: !open || !isSpacesChip || !canReadSpaceCandidates,
  });

  // Contributor map pins for the map-view capture control.
  // Edit mode only: derive from the default-type contributor cards. In create mode
  // calloutId is undefined so the hook skips cleanly (the no-op path).
  const { defaultType: mapPinsDefaultType, getCards: getMapPinCards } = useCrdSpaceContributors(
    open && mode === 'edit' && isContributorsChip ? calloutId : undefined
  );
  const contributorMapPins: ContributorMapPin[] = (getMapPinCards(mapPinsDefaultType) ?? [])
    .filter(card => card.latitude !== undefined && card.longitude !== undefined)
    .map(card => ({
      id: card.id,
      name: card.name,
      avatarUrl: card.avatarUrl,
      roleLabel: card.roleLabel,
      href: card.href,
      latitude: card.latitude as number,
      longitude: card.longitude as number,
    }));

  const [discardOpen, setDiscardOpen] = useState(false);
  const [defaultsOpen, setDefaultsOpen] = useState(false);
  const [columnsDraftOpen, setColumnsDraftOpen] = useState(false);
  const [importTemplateOpen, setImportTemplateOpen] = useState(false);
  // Import-zone validation error (client pre-check OR server FORMAT_NOT_SUPPORTED /
  // STORAGE_UPLOAD_FAILED). Cleared on successful re-stage and on framing-type
  // change (handled inside the FramingChipStrip onChange wrapper below).
  const [collaboraImportError, setCollaboraImportError] = useState<DocumentImportError | null>(null);

  useBeforeUnloadGuard(open && dirty);

  // Collabora "Document" framing is gated by the SPACE_FLAG_OFFICE_DOCUMENTS
  // entitlement on the parent space (level-zero). SpaceContextProvider runs the
  // entitlements query at that level and exposes both the result and a loading
  // flag. While loading, leave the chip enabled so the user doesn't see a
  // disabled flash on first paint; once the query resolves, the entitlement
  // is the final authority.
  const officeDocumentsEnabled =
    spaceContextLoading || entitlements.includes(LicenseEntitlementType.SpaceFlagOfficeDocuments);
  const disabledChips: DisabledChipMap | undefined = officeDocumentsEnabled
    ? undefined
    : { document: { tooltip: t('framing.officeDocumentsNotEnabled') } };
  // The same office-documents entitlement gates the "Document" *response* type:
  // a callout must not offer document contributions on a space that lacks the
  // SPACE_FLAG_OFFICE_DOCUMENTS feature, mirroring the framing gate above.
  const responseDisabledChips: DisabledResponseChipMap | undefined = officeDocumentsEnabled
    ? undefined
    : { document: { tooltip: t('framing.officeDocumentsNotEnabled') } };

  // Image (markdown toolbar + paste/drop) and reference-file upload both read the ambient storage, which differs by
  // mode:
  //   • CREATE → the SPACE, scoped by the outer wrapper above: the callout doesn't exist yet. A regular member has
  //     `FILE_UPLOAD` on the SPACE bucket (but not on ABOUT).
  //   • EDIT → the callout, scoped by `CalloutEditConnector` (`locationType="callout"`).
  // satisfies spec 042 callout-dialog FR-31 / FR-50.
  const ambientStorageConfig = useStorageConfigContext();
  const markdownIntegration = useMarkdownEditorIntegration();
  const editorMarkdownUpload = {
    onImageUpload: markdownIntegration.onImageUpload,
    iframeAllowedUrls: markdownIntegration.iframeAllowedUrls,
    onError: markdownIntegration.onError,
  };
  const referenceUpload = useReferenceFileUpload(ambientStorageConfig);

  const { handleCreateCallout, loading: creating } = useCalloutCreation({ calloutsSetId });
  // Edit-path failures are reported by the global error handler, with the server's reason.
  // The native server serves no updateCallout: an edit goes to the callout post's own native writes.
  const [updatePost, { loading: updating }] = useSettingsUpdateTemplatePostMutation();

  // Inline-rename state for the framing Collabora document, owned here (not in the
  // edit box) so the form's Save button commits any pending rename alongside the
  // rest of the edit. Instantiated with empty ids for non-document callouts, where
  // it stays idle (`editing` never opens, so `save()` is never invoked).
  const editCollaboraDocument = mode === 'edit' ? editCallout?.framing.collaboraDocument : undefined;
  const collaboraRename = useRenameCollaboraDocument({
    collaboraDocumentId: editCollaboraDocument?.id ?? '',
    displayName: editCollaboraDocument?.profile?.displayName ?? '',
    canRename: true,
  });
  const [upsertLink] = useSpaceSettingsUpsertLinkMutation();
  const [deleteLink] = useSpaceSettingsDeleteLinkMutation();
  const [setReferences] = useCalloutSetReferencesMutation();
  const { uploadMediaGalleryVisuals, uploading: mediaGalleryUploading } = useUploadMediaGalleryVisuals();
  const notify = useNotification();
  const handleError = useApolloErrorHandler();
  // A failure that carries no Apollo error gets the generic message.
  const { t: tCore } = useTranslation();

  // --- Edit mode: prefill ----------------------------------------------
  // The native server serves no CalloutContent (it answers 422): the form fills from the native callout the page
  // already holds. Prefill once per callout per open dialog session; closing or leaving edit mode resets the guard.
  const prefilledCalloutIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (mode !== 'edit' || !open) {
      prefilledCalloutIdRef.current = null;
      return;
    }
    if (editCallout && prefilledCalloutIdRef.current !== editCallout.id) {
      const initial = mapCalloutModelToEditFormValues(editCallout);
      prefill(storedSelection ? { ...initial, selectedIds: storedSelection.ids } : initial);
      prefilledCalloutIdRef.current = editCallout.id;
    }
  }, [mode, open, editCallout, storedSelection, prefill]);

  // Create-mode auto-prefill from the active flow state's default callout template (FR-086).
  // Runs once per dialog-open (guarded by the ref, reset on close), reusing the same
  // template-content→form-values path the manual "Find Template" picker uses. A manual pick
  // or user edit afterwards is preserved — the guard prevents re-applying within a session.
  const loadTemplate = useLoadCalloutTemplateFormValues();
  const prefilledDefaultTemplateIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open) {
      prefilledDefaultTemplateIdRef.current = null;
      return;
    }
    if (mode !== 'create' || !defaultTemplateId) return;
    // The clamp below depends on the admin-gated framing allow-list; loading the template before the
    // permissions resolve would clear an admin's default Form/Contributors/Subspaces template to
    // None, and the guard below would then keep it from being re-applied.
    if (!permissionsLoaded) return;
    if (prefilledDefaultTemplateIdRef.current === defaultTemplateId) return;
    prefilledDefaultTemplateIdRef.current = defaultTemplateId;
    void loadTemplate(defaultTemplateId).then(values => {
      // Bail if the dialog closed or the default changed while the content was loading.
      if (!values || prefilledDefaultTemplateIdRef.current !== defaultTemplateId) return;
      // Clamp the template to the active restrictions so a default template can't
      // reintroduce a disallowed framing / response type or re-enable comments.
      prefill(clampFormValuesToRestrictions(values, pickedTemplateRestrictions));
    });
  }, [open, mode, defaultTemplateId, permissionsLoaded, loadTemplate, prefill, pickedTemplateRestrictions]);

  // --- Collabora import staging -----------------------------------------
  // A Collabora source carried in by an applied Callout template
  // (`editMeta.collaboraDocumentId`) is the copy path in
  // `mapFormToCalloutCreationInput`, and it has no control of its own on screen.
  // It therefore has to die with the two gestures that abandon it: leaving the
  // 'document' framing, and picking a blank-create type card — the same two
  // moments that already clear the staged upload it competes with.
  const clearCarriedCollaboraSource = () => {
    if (!values.editMeta?.collaboraDocumentId) return;
    setField('editMeta', { ...values.editMeta, collaboraDocumentId: undefined });
  };

  const setCollaboraImportFile = (file: File | null) => {
    if (!file) {
      setField('collaboraUploadFile', null);
      return;
    }
    const validation = validateCollaboraImportFile([file]);
    if (!validation.ok) {
      setCollaboraImportError(validation.error);
      // Don't stage the file when validation fails — pre-check before any network call.
      setField('collaboraUploadFile', null);
      return;
    }
    setCollaboraImportError(null);
    setField('collaboraUploadFile', file);
    // Auto-prefill the post title from the filename when the title is empty.
    // Pure convenience default: the post title and the document's own name
    // are independent — the server always derives the document's name from
    // the uploaded file, regardless of what the post title ends up as.
    if (!values.title.trim()) {
      setField('title', filenameWithoutExtension(file.name));
    }
  };

  const formatList = COLLABORA_IMPORT_EXTENSIONS_P1.join(', ');
  const capMb = Math.round(COLLABORA_IMPORT_MAX_BYTES / (1024 * 1024));
  const collaboraImportErrorMessage: string | null = deriveCollaboraImportErrorMessage(
    collaboraImportError,
    t,
    formatList,
    capMb
  );

  // Map server errors raised by the create-callout mutation to the appropriate
  // surface. FORMAT_NOT_SUPPORTED + STORAGE_UPLOAD_FAILED render inline near the
  // upload zone (same i18n keys as the client pre-check). STORAGE_SERVICE_UNAVAILABLE
  // is a transport-level concern → dialog-level toast (FR-011, no auto-retry).
  // Anything else is reported here as one error toast.
  // Decisions are driven by the structured `extensions.code` on each
  // `graphQLError` — never by the error's combined message.
  const handleSubmitError = (err: unknown) => {
    const handledCodes = [
      'FORMAT_NOT_SUPPORTED',
      'STORAGE_UPLOAD_FAILED',
      'STORAGE_SERVICE_UNAVAILABLE',
      'DUPLICATE_POLL_OPTION',
    ] as const;
    const code =
      err instanceof ApolloError
        ? err.graphQLErrors.find(gqlErr =>
            handledCodes.includes(gqlErr.extensions?.code as (typeof handledCodes)[number])
          )?.extensions?.code
        : undefined;

    if (code === 'FORMAT_NOT_SUPPORTED') {
      setCollaboraImportError({ kind: 'extension', received: '' });
      return;
    }
    if (code === 'STORAGE_UPLOAD_FAILED') {
      setCollaboraImportError({
        kind: 'size',
        bytes: values.collaboraUploadFile?.size ?? 0,
        maxBytes: COLLABORA_IMPORT_MAX_BYTES,
      });
      return;
    }
    if (code === 'STORAGE_SERVICE_UNAVAILABLE') {
      notify(t('callout.documentImportErrorServiceUnavailable'), 'error');
      return;
    }
    if (code === 'DUPLICATE_POLL_OPTION') {
      notify(t('formForm.validation.optionsDuplicate'), 'error');
      return;
    }
    // Generic fall-through: log, and one message with the server's reason. The native client has no global
    // error link, which is what showed it in legacy.
    logError(new Error('Callout creation mutation failed', { cause: err as Error }));
    if (err instanceof ApolloError) handleError(err);
    else notify(tCore('apollo.errors.generic'), 'error');
  };

  // --- Create path -------------------------------------------------------
  const officeChoiceUnavailable =
    !officeDocumentsEnabled && (values.framingChip === 'document' || values.responseTypes.includes('document'));
  const createAndUpload = async (visibility: CalloutVisibility) => {
    if (referenceUpload.uploading) return;
    if (officeChoiceUnavailable) {
      notify(t('framing.officeDocumentsNotEnabled'), 'error');
      return;
    }
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) return;

    // Strip ineligible (stale) selectedIds before serialising — contributors only
    // (025 T005). The SPACES chip submits `values.selectedIds` unchanged: the
    // server decides what survives (084 FR-014/A11), so nothing the editor cannot
    // see is removed by saving and an errored or still-loading candidate set
    // cannot destroy a selection.
    // Same loading guard as in saveEdit: if candidates aren't loaded yet, skip
    // the strip and let the server be the authority (corr-client-3 / qual-client-1).
    // Unresolved = still loading, skipped for a missing id, OR errored (see saveEdit).
    const candidatesUnresolvedForCreate =
      values.framingChip === 'contributors' && values.selectionMode === 'custom' && contributorCandidatesUnresolved;

    const eligibleSelectedIdsForCreate = (() => {
      if (values.selectionMode !== 'custom') return values.selectedIds;
      if (candidatesUnresolvedForCreate) return values.selectedIds;
      if (values.framingChip === 'contributors') {
        const chips = resolveContributorChips(values.selectedIds);
        return omitIneligibleIds(values.selectedIds, chips);
      }
      return values.selectedIds;
    })();
    const valuesForCreate =
      eligibleSelectedIdsForCreate !== values.selectedIds
        ? { ...values, selectedIds: eligibleSelectedIdsForCreate }
        : values;

    const { input, collaboraUploadFile } = mapFormToCalloutCreationInput(valuesForCreate, {
      visibility,
      whiteboardFallbackDisplayName: t('callout.whiteboard'),
      collaboraFallbackDisplayName: t('callout.defaultDocumentName'),
    });

    const selectedTemplate = values.sourceTemplate;
    let templateCopy: CalloutTemplateCopy | undefined;
    if (selectedTemplate) {
      const initial = form.initialValues;
      const overrides = new Set<keyof CalloutFormValues>(['title', 'description', 'responseTypes', 'notifyMembers']);
      if (values.taskBoard) {
        overrides.add('contributorCollection').add('cardVariant');
      }
      const onlyOverrides = (Object.keys(values) as (keyof CalloutFormValues)[]).every(
        key => overrides.has(key) || isEqual(values[key], initial[key])
      );
      const allowedSubset = values.responseTypes.every(type => selectedTemplate.responseTypes.includes(type));
      // Copy overrides support the response subset and board settings. Comment changes use the ordinary create path.
      const preservesComments =
        values.framingCommentsEnabled === selectedTemplate.framingCommentsEnabled &&
        values.contributionCommentsEnabled === selectedTemplate.contributionCommentsEnabled;
      if (onlyOverrides && allowedSubset && preservesComments) {
        const changedTypes = !isEqual(values.responseTypes, selectedTemplate.responseTypes);
        const changedBoardSettings =
          values.taskBoard &&
          (!isEqual(values.contributorCollection, initial.contributorCollection) ||
            values.cardVariant !== initial.cardVariant);
        const post = changedTypes || changedBoardSettings ? calloutBlueprint(input).post : undefined;
        templateCopy = {
          id: selectedTemplate.id,
          profile: {
            ...(values.title !== initial.title && { display_name: values.title.trim() }),
            ...(values.description !== initial.description && { description: values.description }),
          },
          data: {
            ...(changedTypes && { allowed_response_types: post?.allowed_response_types }),
            ...(changedBoardSettings && { settings: post?.settings }),
          },
        };
      } else if (selectedTemplate.maskedFraming) {
        notify(t('tabs.unavailable'), 'error');
        return;
      }
    }

    // Flow-state classification: tag the new callout with the active phase so it
    // appears under the right tab. No-op when called from a non-flow-state page.
    const flowStateTagsets = buildFlowStateClassificationTagsets(activeFlowStateName);
    if (flowStateTagsets) {
      input.classification = { tagsets: flowStateTagsets };
    }

    // A source callout's default whiteboard (legacy createCallout copied it from contributionDefaults.sourceCalloutID)
    // becomes the form's draft first, which the new callout adopts. A refused copy has been reported by the draft
    // hook's request; the form stays open.
    const defaults = input.contributionDefaults;
    if (!templateCopy && defaults?.sourceCalloutID) {
      const draft = await defaultWhiteboardDraft.materialize();
      if (!draft) return;
      input.contributionDefaults = { ...defaults, draftWhiteboardID: draft.whiteboardID };
    }

    let result: Awaited<ReturnType<typeof handleCreateCallout>>;
    try {
      // Collabora-document framing's upload path passes the file as the second arg; the
      // hook imports it as the created document.
      result = await handleCreateCallout(input, collaboraUploadFile, templateCopy);
    } catch (err) {
      handleSubmitError(err);
      return;
    }
    if (!result) return;

    try {
      if (!templateCopy && input.framing.type === CalloutFramingType.MediaGallery) {
        // Natively the gallery is the created post itself.
        if (values.mediaGalleryVisuals.length > 0) {
          await uploadMediaGalleryVisuals({
            mediaGalleryId: result.id,
            visuals: values.mediaGalleryVisuals,
            reuploadVisuals: true,
          });
        }
      }
    } catch (err) {
      logError(new Error('Callout post-create visual upload failed', { cause: err as Error }));
      notify(t('callout.uploadAfterCreateFailed'), 'error');
    } finally {
      framingWhiteboardDraft.consumed();
      defaultWhiteboardDraft.consumed();
      reset();
      onOpenChange(false);
    }
  };

  // --- Edit path ---------------------------------------------------------
  const pollId = editCallout?.framing.poll?.id ?? values.editMeta?.pollId;
  const pollMgmt = usePollOptionManagement({ pollId: calloutId ?? '' });
  const [savingEdit, setSavingEdit] = useState(false);
  const submitting =
    creating ||
    updating ||
    mediaGalleryUploading ||
    framingWhiteboardDraft.loading ||
    defaultWhiteboardDraft.loading ||
    pollMgmt.loading ||
    savingEdit;
  const [confirmVoteRemoval, setConfirmVoteRemoval] = useState<{ options: number; votes: number }>();

  // Poll open/closed status. Unlike the option edits (which are diffed and flushed
  // on save), the status toggle applies immediately on confirm — matching the
  // pre-CRD MUI behaviour. The mutation returns `...PollDetails`, so the Apollo
  // cache updates `framing.poll.status` and the form re-renders from it; there is
  // no local status field to keep in sync.
  const pollStatus = editCallout?.framing.poll?.status;
  const [setPollStatus] = useCalloutSetPollStatusMutation();

  const handlePollStatusChange = async (status: 'open' | 'closed') => {
    if (!pollId || !calloutId) return;
    try {
      // the poll is the callout's own post: close or reopen it there
      await setPollStatus({ variables: { post: calloutId, event: status === 'closed' ? 'close' : 'reopen' } });
      notify(
        status === 'closed' ? t('pollForm.statusChange.closeSuccess') : t('pollForm.statusChange.reopenSuccess'),
        'success'
      );
    } catch (err) {
      logError(new Error('Poll status change failed', { cause: err as Error }));
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native
      // client has no global error link.
      if (err instanceof ApolloError) handleError(err);
      else notify(tCore('apollo.errors.generic'), 'error');
    }
  };

  // Form (edit mode only): whether the persisted Form has — or, for an editor who cannot read every response,
  // may have — responses. Nothing is locked by them; they drive the widening confirmation and the type-change
  // hint. The persisted form comes from the server payload, never from the editable form values.
  const persistedForm = mode === 'edit' ? editCallout?.framing.form : undefined;
  const { data: formResponsesData, refetch: refetchFormResponses } = useCalloutFormSummaryQuery({
    variables: { id: persistedForm?.id ?? '' },
    skip: mode !== 'edit' || !open || values.framingChip !== 'form' || !persistedForm,
    fetchPolicy: 'network-only',
  });
  const formResponsesScope = formResponsesData?.post;
  const formSummary = postFraming(formResponsesScope?.content);
  const formEditContext: FormEditContext | undefined =
    mode === 'edit' && persistedForm
      ? {
          savedVisibility: formSettingsFromServer(persistedForm.settings).visibility,
          // The (sub)space whose members the visibility setting refers to, as the fill-in notice names it.
          spaceName: subspace?.about.profile.displayName || space?.about.profile.displayName || '',
          // Until the lookup answers, the count is unknown: treat it like an editor who cannot read it.
          canReadAll: formResponsesScope?.can.readAllResponses ?? false,
          responseCount: formSummary?.__typename === 'FormContent' ? formSummary.responseCount : 0,
        }
      : undefined;
  const { save: saveFormDefinition } = useCalloutFormDefinitionSave();
  const formDefinitionDirty = formDefinitionChanged(values, form.initialValues);

  const saveEdit = async (confirmed = { options: 0, votes: 0 }) => {
    if (!calloutId || referenceUpload.uploading) return;
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) return;

    const originalPollOptions = form.initialValues.pollOptions.map(option => ({
      id: option.id ?? '',
      text: option.text,
    }));
    const { toAdd, toRemove, toUpdate, orderedIds } = diffPollOptions(originalPollOptions, values.pollOptions);
    const needsVoteConfirmation = (latest: Awaited<ReturnType<typeof pollMgmt.readOptions>>) => {
      const removed = latest.filter(option => toRemove.includes(option.id));
      const votes = removed.reduce((count, option) => count + (option.votes ?? 0), 0);
      if (votes > 0 && (votes > confirmed.votes || removed.length > confirmed.options)) {
        setConfirmVoteRemoval({ options: removed.length, votes });
        return true;
      }
      return false;
    };

    if (pollId && toRemove.length > 0) {
      try {
        if (needsVoteConfirmation(await pollMgmt.readOptions())) return;
      } catch (error) {
        setConfirmVoteRemoval(undefined);
        if (error instanceof ApolloError) handleError(error);
        else notify(tCore('apollo.errors.generic'), 'error');
        return;
      }
    }
    setConfirmVoteRemoval(undefined);

    // Commit a pending framing-document rename as part of Save (the edit box has
    // no ✓ of its own). Only when the input is open; unchanged is a no-op inside
    // the hook. On validation/save failure keep the dialog open — the box shows
    // the inline error — and abort the rest of the save.
    if (collaboraRename.editing) {
      const renamed = await collaboraRename.save();
      if (!renamed) return;
    }

    // The Form definition never rides `updateCallout`: it is saved through its own mutation, before
    // anything else is persisted, so a rejection keeps the dialog open with a localized reason instead of
    // leaving the Post half-saved.
    const formId = values.editMeta?.formId;
    if (values.framingChip === 'form' && formId && formDefinitionDirty) {
      const outcome = await saveFormDefinition(formId, {
        title: values.formTitle,
        description: values.formDescription,
        questions: values.formQuestions,
        settings: values.formSettings,
      });
      if (!outcome.ok) {
        logError(new Error('Form definition save failed', { cause: outcome.error as Error }));
        notify(outcome.message, 'error');
        void refetchFormResponses();
        return;
      }
      void refetchFormResponses();
      // Adopt the ids the server assigned so a retry of a later step does not re-create new rows.
      if (outcome.form) {
        const saved = outcome.form;
        setValues(current => ({
          ...current,
          ...formHeaderFromServer(saved),
          formQuestions: formQuestionsFromServer(saved),
          formSettings: formSettingsFromServer(saved.settings),
        }));
      }
    }

    // The native save (the server serves no updateCallout): the edits a post update carries go to updatePost on the
    // callout post (calloutEditsToPostUpdate, the mapper the template save-as uses), its references to its links
    // (role reference); an edit no native write carries yet is reported, never dropped silently.
    const { edit, unsaved } = calloutEditsToPostUpdate(values, form.initialValues);

    const selection = selectionReadError ? undefined : calloutSelectionWrites(calloutId, values, form.initialValues);
    if (selection) edit.settings = { ...edit.settings, ...selection.settings };

    const refetchQueries = EDIT_REFETCH;
    try {
      if (Object.keys(edit).length > 0) {
        await updatePost({ variables: { id: calloutId, ...edit }, refetchQueries, awaitRefetchQueries: true });
      }
      if (selection?.references) await setReferences({ variables: selection.references, refetchQueries });
      for (const row of values.referenceRows) {
        if (row.name.trim().length === 0 || row.uri.trim().length === 0) continue;
        const before = row.id ? form.initialValues.referenceRows.find(reference => reference.id === row.id) : undefined;
        if (before && isEqual(before, row)) continue;
        await upsertLink({
          variables: {
            owner: calloutId,
            id: row.id || undefined,
            role: 'reference',
            uri: ensureHttps(row.uri),
            title: row.name.trim(),
            description: row.description?.trim() || undefined,
          },
          refetchQueries,
        });
      }
      const kept = new Set(values.referenceRows.flatMap(row => (row.id ? [row.id] : [])));
      for (const id of values.editMeta?.originalReferenceIds ?? []) {
        if (!kept.has(id)) await deleteLink({ variables: { id }, refetchQueries });
      }
    } catch (err) {
      logError(new Error('Callout update failed', { cause: err as Error }));
      // Tell the admin the save did not go through, with the server's reason: one message, as upstream's global
      // error link shows it (#10654); the native client has no global error link.
      if (err instanceof ApolloError) handleError(err);
      else notify(tCore('apollo.errors.generic'), 'error');
      // Reload the candidate data so a concurrent change (a member who left, a space moved out of the account)
      // is reflected: for CONTRIBUTORS the refreshed set strips the departed entry and the re-save can succeed
      // (025 T005); for SPACES the rejected id renders as the "no longer available" chip the admin removes
      // (084 FR-014/FR-022) — do not strip it for them (rejected alternative A24).
      if (values.selectionMode === 'custom') {
        if (values.framingChip === 'contributors') refetchContributorCandidates();
        else if (values.framingChip === 'spaces') accountSpaceCandidates.refetch();
      }
      return;
    }
    defaultWhiteboardDraft.consumed();

    // Media gallery diff — mirrors MUI EditCalloutDialog lines 305-316; natively the gallery is the post itself.
    if (unsaved.includes('mediaGalleryVisuals')) {
      try {
        await uploadMediaGalleryVisuals({
          mediaGalleryId: calloutId,
          visuals: values.mediaGalleryVisuals,
          existingVisualIds: form.initialValues.mediaGalleryVisuals.flatMap(v => (v.id ? [v.id] : [])),
          originalSortOrders: Object.fromEntries(
            form.initialValues.mediaGalleryVisuals.flatMap(v => (v.id ? [[v.id, v.sortOrder ?? 0]] : []))
          ),
        });
      } catch (err) {
        logError(new Error('Callout media-gallery upload failed', { cause: err as Error }));
        notify(t('callout.uploadAfterCreateFailed'), 'error');
      }
    }

    // Poll option diff — leave the dialog open on failure so the user can
    // retry; everything else has already been persisted.
    if (pollId && (toAdd.length || toRemove.length || toUpdate.length || orderedIds.length)) {
      try {
        const latest = await pollMgmt.readOptions();
        if (needsVoteConfirmation(latest)) return;

        const originalById = new Map(originalPollOptions.map(option => [option.id, option.text]));
        const latestById = new Map(latest.map(option => [option.id, option.value]));
        const before = latest.map(option => ({ id: option.id, text: option.value }));
        const after = [
          ...values.pollOptions.flatMap(option => {
            if (!option.id) return [option];
            const currentText = latestById.get(option.id);
            if (currentText === undefined) return [];
            return [{ ...option, text: option.text === originalById.get(option.id) ? currentText : option.text }];
          }),
          ...before.filter(option => !originalById.has(option.id)),
        ];
        await applyPollOptionDiff(pollMgmt, before, after);
      } catch (err) {
        logError(new Error('Poll option save failed', { cause: err as Error }));
        // One message with the server's reason, as upstream's global error link shows it (#10654); the native
        // client has no global error link.
        if (err instanceof ApolloError) handleError(err);
        else notify(tCore('apollo.errors.generic'), 'error');
        return;
      }
    }

    if (unsaved.some(key => !WRITTEN_BESIDE_POST.has(key))) notify(tCore(NOT_AVAILABLE_YET_KEY), 'warning');
    reset();
    onOpenChange(false);
  };

  const handlePublish = () => createAndUpload(CalloutVisibility.Published);
  const handleSaveDraft = () => createAndUpload(CalloutVisibility.Draft);
  const handleSaveEdit = async (confirmed?: typeof confirmVoteRemoval) => {
    if (submitting) return;
    setSavingEdit(true);
    try {
      await saveEdit(confirmed);
    } finally {
      setSavingEdit(false);
    }
  };

  const discardWhiteboardDrafts = async () => {
    const [framingDiscarded, defaultDiscarded] = await Promise.all([
      framingWhiteboardDraft.discard(),
      defaultWhiteboardDraft.discard(),
    ]);
    return framingDiscarded && defaultDiscarded;
  };

  const requestClose = (nextOpen: boolean) => {
    if (nextOpen) {
      onOpenChange(true);
      return;
    }
    if (mode === 'edit' && submitting) return;
    if (dirty && !submitting) {
      setDiscardOpen(true);
      return;
    }
    void discardWhiteboardDrafts().then(discarded => {
      if (!discarded) return;
      reset();
      onOpenChange(false);
    });
  };

  const handleDiscardConfirm = async () => {
    const discarded = await discardWhiteboardDrafts();
    if (!discarded) return;
    setDiscardOpen(false);
    reset();
    onOpenChange(false);
  };

  // Find Template — default behaviour opens the built-in connector; a parent
  // can still override via the `onFindTemplate` prop.
  const handleFindTemplate = onFindTemplate ?? (() => setImportTemplateOpen(true));

  const canSubmit = values.title.trim().length > 0;
  // Same measure as the form's `description` rule, so the counter, the live
  // message and the blocked footer can never disagree with the validator.
  const descriptionOverLimit = values.description.length > LONG_MARKDOWN_TEXT_LENGTH;
  // Submit-time errors win; the live length message fills the gap before a submit.
  const descriptionError =
    errors.description ??
    (descriptionOverLimit ? t('crd-common:components.wysiwyg-editor.validation.maxLength') : undefined);
  const blockedReason = referenceUpload.uploading
    ? 'filesUploading'
    : !canSubmit
      ? 'titleRequired'
      : descriptionOverLimit
        ? 'descriptionTooLong'
        : undefined;
  const notifySwitch =
    mode === 'create' && canSubmit ? (
      <div className="flex items-center gap-2">
        <Switch
          id="add-post-notify-members"
          checked={values.notifyMembers}
          onCheckedChange={v => setField('notifyMembers', v)}
          disabled={submitting}
        />
        <Label htmlFor="add-post-notify-members" className="text-body text-muted-foreground">
          {t('forms.notifyMembers')}
        </Label>
      </div>
    ) : null;

  const defaultsType = values.responseTypes.includes('whiteboard')
    ? 'whiteboard'
    : values.responseTypes.includes('post')
      ? 'post'
      : values.responseTypes.includes('memo')
        ? 'memo'
        : 'none';

  return (
    <>
      <AddPostModal
        open={open}
        onOpenChange={requestClose}
        mode={mode}
        dirty={dirty}
        submitting={submitting}
        blockedReason={blockedReason}
        title={{
          value: values.title,
          onChange: v => setField('title', v),
          error: errors.title,
          maxLength: SMALL_TEXT_LENGTH,
          counterThreshold: TITLE_COUNTER_THRESHOLD,
        }}
        descriptionSlot={
          <div className="space-y-1.5">
            <MarkdownEditor
              value={values.description}
              onChange={v => setField('description', v)}
              placeholder={t('forms.descriptionPlaceholder')}
              onImageUpload={disableRichMedia ? undefined : editorMarkdownUpload.onImageUpload}
              iframeAllowedUrls={editorMarkdownUpload.iframeAllowedUrls}
              onError={editorMarkdownUpload.onError}
              hideImageOptions={disableRichMedia}
              maxLength={LONG_MARKDOWN_TEXT_LENGTH}
              error={descriptionError}
            />
          </div>
        }
        framingZoneSlot={
          hideFramingZone ? undefined : (
            <div className="space-y-4">
              <FramingChipStrip
                value={values.framingChip}
                allowedChips={framingAllowList}
                onChange={chip => {
                  // In edit mode the strip only ever emits `'none'` (clearing the
                  // framing, after the confirmation dialog); type-switching is
                  // disabled. In create mode any chip can fire.
                  // When switching framing AWAY from 'document', clear any staged
                  // upload so the file does not persist invisibly under another
                  // framing type (Edge Case in spec.md).
                  if (chip !== 'document' && values.framingChip === 'document') {
                    setField('collaboraUploadFile', null);
                    setCollaboraImportError(null);
                    clearCarriedCollaboraSource();
                  }
                  if (chip !== 'whiteboard' && values.framingChip === 'whiteboard') {
                    void framingWhiteboardDraft.discard();
                  }
                  setField('framingChip', chip);
                }}
                editMode={mode === 'edit'}
                fixedKindChips={FIXED_KIND_FRAMING_CHIPS}
                disabledChips={disabledChips}
              />
              {selectionReadError && (
                <p role="alert" className="text-caption text-destructive">
                  {selectionReadError}
                </p>
              )}
              <FramingEditorConnector
                mode={mode}
                calloutId={calloutId}
                editMemoId={values.editMeta?.memoId}
                editWhiteboard={mode === 'edit' ? editCallout?.framing.whiteboard : undefined}
                editWhiteboardShareUrl={mode === 'edit' ? editCallout?.framing.profile.url : undefined}
                editCollaboraDocumentId={mode === 'edit' ? editCallout?.framing.collaboraDocument?.id : undefined}
                editCollaboraDocumentDisplayName={
                  mode === 'edit' ? editCallout?.framing.collaboraDocument?.profile?.displayName : undefined
                }
                collaboraRename={editCollaboraDocument ? collaboraRename : undefined}
                framingType={values.framingChip}
                linkUrl={values.linkUrl}
                onLinkUrlChange={v => setField('linkUrl', v)}
                linkUrlError={errors.linkUrl}
                linkDisplayName={values.linkDisplayName}
                onLinkDisplayNameChange={v => setField('linkDisplayName', v)}
                linkDisplayNameError={errors.linkDisplayName}
                pollQuestion={values.pollQuestion}
                onPollQuestionChange={v => setField('pollQuestion', v)}
                pollQuestionError={errors.pollQuestion}
                pollOptions={values.pollOptions}
                onPollOptionsChange={v => setField('pollOptions', v)}
                pollOptionsError={errors.pollOptions}
                pollAllowMultiple={values.pollAllowMultiple}
                onPollAllowMultipleChange={v => setField('pollAllowMultiple', v)}
                pollAllowCustomOptions={values.pollAllowCustomOptions}
                onPollAllowCustomOptionsChange={v => setField('pollAllowCustomOptions', v)}
                pollHideResultsUntilVoted={values.pollHideResultsUntilVoted}
                onPollHideResultsUntilVotedChange={v => setField('pollHideResultsUntilVoted', v)}
                pollShowVoterAvatars={values.pollShowVoterAvatars}
                onPollShowVoterAvatarsChange={v => setField('pollShowVoterAvatars', v)}
                // Only an existing poll has a status to toggle — a poll being created is
                // always open, so the toggle stays hidden until there is a `pollId`.
                pollStatus={pollStatus === PollStatus.Closed ? 'closed' : pollId ? 'open' : undefined}
                formTitle={values.formTitle}
                onFormTitleChange={v => setField('formTitle', v)}
                formDescription={values.formDescription}
                onFormDescriptionChange={v => setField('formDescription', v)}
                formQuestions={values.formQuestions}
                onFormQuestionsChange={v => setField('formQuestions', v)}
                formQuestionsErrors={formQuestionErrors(errors)}
                formSettings={values.formSettings}
                onFormSettingsChange={v => setField('formSettings', v)}
                formEditContext={formEditContext}
                onPollStatusChange={handlePollStatusChange}
                whiteboardConfigured={values.whiteboardConfigured}
                whiteboardTitle={values.title.trim() || t('callout.whiteboard')}
                whiteboardDraft={values.framingChip === 'whiteboard' ? framingWhiteboardDraft : undefined}
                whiteboardPreviewImages={values.whiteboardPreviewImages}
                whiteboardPreviewServerUrl={values.whiteboardPreviewServerUrl}
                memoMarkdown={values.memoMarkdown}
                onMemoMarkdownChange={v => setField('memoMarkdown', v)}
                memoUpload={editorMarkdownUpload}
                mediaGalleryVisuals={values.mediaGalleryVisuals}
                onMediaGalleryVisualsChange={v => setField('mediaGalleryVisuals', v)}
                collaboraDocumentType={values.collaboraDocumentType}
                onCollaboraDocumentTypeChange={v => {
                  // Picking a blank-create card abandons a template-carried source the
                  // same way the picker's own handler drops a staged file.
                  clearCarriedCollaboraSource();
                  setField('collaboraDocumentType', v);
                }}
                collaboraUpload={
                  mode === 'create'
                    ? {
                        acceptAttr: COLLABORA_IMPORT_ACCEPT_ATTR,
                        file: values.collaboraUploadFile,
                        onFileChange: setCollaboraImportFile,
                        error: collaboraImportError,
                        onError: setCollaboraImportError,
                        errorMessage: collaboraImportErrorMessage,
                        busy: creating,
                        labelHint: t('callout.documentImportHint'),
                        labelMaxSize: t('callout.documentImportMaxSize', { cap: capMb }),
                        labelRemoveFile: t('callout.documentImportRemoveFile'),
                        labelOr: t('callout.documentImportOr'),
                      }
                    : undefined
                }
                contributorCollection={values.contributorCollection}
                onContributorCollectionChange={v =>
                  setField(
                    'contributorCollection',
                    // Preserve the current mapView when the CRD type-config field
                    // changes (it only emits types/defaultType/defaultView — the
                    // capture control handles mapView separately).
                    healContributorCollection({ ...v, mapView: values.contributorCollection.mapView })
                  )
                }
                contributorCollectionError={errors.contributorCollection}
                selectionMode={values.selectionMode}
                onSelectionModeChange={next => setField('selectionMode', next)}
                selectedIds={values.selectedIds}
                onSelectedIdsChange={ids => setField('selectedIds', ids)}
                cardVariant={values.cardVariant}
                onCardVariantChange={next => setField('cardVariant', next)}
                contributorCandidates={contributorCandidates}
                resolveContributorChips={resolveContributorChips}
                contributorCandidatesLoading={contributorCandidatesLoading}
                contributorCandidatesUnresolved={contributorCandidatesUnresolved}
                spaceCandidates={accountSpaceCandidates}
                canEditSpaceSelection={mode === 'create' || canReadSpaceCandidates}
                unavailableSelectionIds={storedSelection?.unavailableIds}
                selectionReadFailed={Boolean(selectionReadError)}
                contributorMapPins={contributorMapPins}
                contributorMapView={values.contributorCollection.mapView}
                onContributorMapViewChange={view =>
                  setField('contributorCollection', {
                    ...values.contributorCollection,
                    mapView: view,
                  })
                }
              />
            </div>
          )
        }
        responsesZoneSlot={
          <div className="space-y-4">
            <ResponseTypeChipStrip
              values={values.responseTypes}
              allowedChips={responseAllowList}
              disabledChips={responseDisabledChips}
              onChange={responseTypes => setValues(prev => ({ ...prev, responseTypes, taskBoard: false }))}
              showTasksChip={
                isTaskBoardEnabled() &&
                (values.taskBoard || (mode === 'create' && (!responseAllowList || responseAllowList.includes('post'))))
              }
              tasksActive={values.taskBoard}
              tasksLabel={tTaskBoard('create.option')}
              onSelectTasks={() =>
                setValues(prev => ({
                  ...prev,
                  taskBoard: !prev.taskBoard,
                  responseTypes: prev.taskBoard ? [] : ['post'],
                  taskBoardCardType: undefined,
                }))
              }
              locked={mode === 'edit'}
            />
            <ResponsePanel
              key={contentGeneration}
              types={values.responseTypes}
              allowedActors={values.allowedActors}
              onAllowedActorsChange={v => setField('allowedActors', v)}
              contributionCommentsEnabled={values.contributionCommentsEnabled}
              onContributionCommentsEnabledChange={v => setField('contributionCommentsEnabled', v)}
              showContributionComments={showContributionComments}
              prePopulateLinkRows={mode === 'create' ? values.prePopulateLinkRows : undefined}
              onPrePopulateLinkRowsChange={mode === 'create' ? v => setField('prePopulateLinkRows', v) : undefined}
              prePopulateLinkErrors={errors as Record<string, string | undefined>}
              prePopulateLinkFileUpload={referenceUpload.onFileUpload}
              prePopulateLinkUploadAccept={referenceUpload.accept}
              onSetDefaults={defaultsType !== 'none' ? () => setDefaultsOpen(true) : undefined}
              disabled={submitting}
            />
            {mode === 'create' && values.taskBoard && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setColumnsDraftOpen(true)}
                disabled={submitting}
              >
                <Columns3 className="w-4 h-4" aria-hidden="true" />
                {tTaskBoard('columns.manage')}
              </Button>
            )}
          </div>
        }
        moreOptionsSlot={
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-caption text-muted-foreground">{t('forms.tagsLabel')}</Label>
              <TagsInput
                value={values.tags}
                onChange={tags => setField('tags', tags)}
                placeholder={t('forms.tagsPlaceholder')}
                minLength={2}
                formatTooShortErrorMessage={min => t('forms.tagsTooShort', { min })}
                icon={<Hash className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />}
              />
            </div>
            {showFramingComments && (
              <AllowCommentsField
                value={values.framingCommentsEnabled}
                onChange={v => setField('framingCommentsEnabled', v)}
                disabled={submitting}
              />
            )}
            <ReferencesEditor
              key={contentGeneration}
              rows={values.referenceRows}
              onChange={rows => setField('referenceRows', rows)}
              errors={referenceRowErrors(errors)}
              disabled={submitting}
              onFileUpload={referenceUpload.onFileUpload}
              uploadAccept={referenceUpload.accept}
            />
          </div>
        }
        notifySwitchSlot={notifySwitch}
        onSubmit={mode === 'create' ? handlePublish : handleSaveEdit}
        onSaveDraft={mode === 'create' ? handleSaveDraft : undefined}
        onFindTemplate={mode === 'create' ? handleFindTemplate : undefined}
        // A pick is clamped to the admin-gated framing allow-list; that is only trustworthy once the
        // permission contexts have loaded (they default to `canUpdate: false`), so the picker stays
        // closed until then rather than silently clearing an admin's Form pick to None.
        findTemplateDisabled={!permissionsLoaded}
      />
      <ConfirmationDialog
        open={open && confirmVoteRemoval !== undefined}
        onOpenChange={next => !next && setConfirmVoteRemoval(undefined)}
        title={t('pollForm.removalTitle')}
        description={t('pollForm.removalDescription', confirmVoteRemoval ?? { options: 0, votes: 0 })}
        confirmLabel={t('forms.save')}
        variant="destructive"
        loading={savingEdit}
        onConfirm={event => {
          event.preventDefault();
          void handleSaveEdit(confirmVoteRemoval);
        }}
      />
      <DiscardChangesDialog open={discardOpen} onOpenChange={setDiscardOpen} onConfirm={handleDiscardConfirm} />
      <TaskColumnsDraftDialog
        open={columnsDraftOpen}
        onOpenChange={setColumnsDraftOpen}
        columns={values.taskBoardColumns}
        onSave={columns => setField('taskBoardColumns', columns)}
      />
      <ResponseDefaultsConnector
        open={defaultsOpen}
        onOpenChange={setDefaultsOpen}
        type={defaultsType}
        showDescription={values.responseTypes.includes('post') || values.responseTypes.includes('memo')}
        spaceId={space.levelZeroSpaceId}
        values={values.contributionDefaults}
        onSave={next => setField('contributionDefaults', next)}
        whiteboardDraft={defaultWhiteboardDraft}
        // Edit mode seeds the draft from this callout's stored default. The value has to
        // stay stable for the form's lifetime because it is part of the draft's source
        // key, so it keys off the mode rather than off whether a default currently
        // exists — a callout without one simply materializes a blank draft.
        existingDefaultSourceCalloutId={mode === 'edit' ? calloutId : undefined}
        markdownUpload={editorMarkdownUpload}
      />
      {mode === 'create' && (
        <TemplateImportConnector
          open={importTemplateOpen}
          onOpenChange={setImportTemplateOpen}
          isFormDirty={dirty}
          onTemplateSelected={values => prefill(clampFormValuesToRestrictions(values, pickedTemplateRestrictions))}
        />
      )}
    </>
  );
}
