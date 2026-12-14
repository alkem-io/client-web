import {
  CalloutAllowedActors,
  CalloutContributionType,
  CalloutFramingType,
  CalloutSelectionMode,
  CalloutVisibility,
  type CreateCalloutTaskBoardInput,
  PollResultsDetail,
  PollResultsVisibility,
} from '@/core/apollo/generated/graphql-schema';
import { ensureHttps } from '@/crd/lib/ensureHttps';
import type { CalloutCreationType } from '@/domain/collaboration/calloutsSet/useCalloutCreation/useCalloutCreation';
import type { MemoFieldSubmittedValues } from '@/domain/collaboration/memo/model/MemoFieldSubmittedValues';
import { mapFormValuesToCreateInput } from '@/main/crdPages/space/callout/calloutFormDefinitionMapper';
import { contributorCollectionToServer } from '@/main/crdPages/space/callout/contributorCollectionMapper';
import { cardVariantToServer } from '@/main/crdPages/space/callout/spaceCollectionCardVariant';
import {
  type AllowedActors,
  type CalloutFormValues,
  type FramingChip,
  framingExcludesResponses,
  type ResponseType,
} from '@/main/crdPages/space/hooks/useCrdCalloutForm';

/**
 * Pure mapping helpers between the CRD callout form state and the server input
 * shape. No Apollo, no side effects. Imported by `CalloutFormConnector`.
 */

const FRAMING_CHIP_TO_SERVER: Record<FramingChip, CalloutFramingType> = {
  none: CalloutFramingType.None,
  whiteboard: CalloutFramingType.Whiteboard,
  memo: CalloutFramingType.Memo,
  document: CalloutFramingType.CollaboraDocument,
  cta: CalloutFramingType.Link,
  image: CalloutFramingType.MediaGallery,
  poll: CalloutFramingType.Poll,
  contributors: CalloutFramingType.Contributors,
  // Feature 013: the "Subspaces" chip. Config-free — the SPACES framing carries no
  // settings/config; only framing profile (name/description) is sent (FR-004b).
  spaces: CalloutFramingType.Spaces,
  form: CalloutFramingType.Form,
};

const RESPONSE_TO_CONTRIBUTION_TYPE: Record<ResponseType, CalloutContributionType | undefined> = {
  none: undefined,
  link: CalloutContributionType.Link,
  post: CalloutContributionType.Post,
  memo: CalloutContributionType.Memo,
  whiteboard: CalloutContributionType.Whiteboard,
  document: CalloutContributionType.CollaboraDocument,
};

export const framingChipToServer = (chip: FramingChip): CalloutFramingType => FRAMING_CHIP_TO_SERVER[chip];
export const responseTypeToServer = (type: ResponseType): CalloutContributionType | undefined =>
  RESPONSE_TO_CONTRIBUTION_TYPE[type];

/**
 * Maps `allowedActors` (two independent switches with a hierarchy rule — plan D4)
 * to the server enum `CalloutAllowedActors`.
 *
 * - `{ members: true,  admins: true  }` → Members
 * - `{ members: false, admins: true  }` → Admins
 * - `{ members: false, admins: false }` → None
 * - `{ members: true,  admins: false }` → unreachable (hierarchy enforces admins=true)
 */
export const allowedActorsToServer = (actors: AllowedActors): CalloutAllowedActors => {
  if (actors.members && actors.admins) return CalloutAllowedActors.Members;
  if (!actors.members && actors.admins) return CalloutAllowedActors.Admins;
  return CalloutAllowedActors.None;
};

/** Inverse of `allowedActorsToServer`, used on edit pre-fill. */
export const allowedActorsFromServer = (value: CalloutAllowedActors | undefined): AllowedActors => {
  switch (value) {
    case CalloutAllowedActors.Members:
      return { members: true, admins: true };
    case CalloutAllowedActors.Admins:
      return { members: false, admins: true };
    default:
      return { members: false, admins: false };
  }
};

/**
 * Splits a comma-separated tags string into a deduplicated array. Empty strings
 * are dropped, whitespace trimmed. See spec D3 / FR-61.
 */
export const tagsStringToArray = (raw: string): string[] =>
  Array.from(
    new Set(
      raw
        .split(',')
        .map(t => t.trim())
        .filter(Boolean)
    )
  );

export type MapFormOptions = {
  visibility: CalloutVisibility;
  /** i18n-resolved fallback used when the framing has no title. */
  whiteboardFallbackDisplayName: string;
  /** i18n-resolved fallback used when a Collabora document framing has no title. */
  collaboraFallbackDisplayName: string;
};

/**
 * Local extension of `CalloutCreationType.framing` to include the `memo` field
 * that the server supports but the domain's base interface omits. The server
 * accepts this shape — `CalloutCreationTypeWithPreviewImages.framing.memo` is
 * the canonical model — but we cannot use the "WithPreviewImages" alias here
 * because it *requires* `whiteboard.previewImages`, and the create input carries
 * none: the server copies the source or draft whiteboard's visuals.
 */
export type CalloutCreationInput = Omit<CalloutCreationType, 'framing'> & {
  framing: CalloutCreationType['framing'] & {
    memo?: MemoFieldSubmittedValues;
  };
  /**
   * When present, creates this callout as a Tasks board. The domain
   * `CalloutCreationType` omits this additive field, so it lives on the local
   * extension; the server input (`CreateCalloutOnCalloutsSetInput`) accepts it.
   */
  taskBoard?: CreateCalloutTaskBoardInput;
};

export type MapFormResult = {
  input: CalloutCreationInput;
  /**
   * File staged for upload as the Collabora document framing's bytes. Set only
   * when `framingChip === 'document'` AND `values.collaboraUploadFile` is non-null.
   * The connector passes this as the second argument to `handleCreateCallout`.
   * On the upload path, `input.framing.collaboraDocument` is `{}` or `{ displayName }`
   * depending on the typed-vs-prefill comparison; `documentType` is server-derived
   * from the file's MIME and never sent.
   */
  collaboraUploadFile?: File;
};

/**
 * Pure mapper: form values → server create input + client-only preview blobs.
 * Preview blobs are NOT sent with the mutation; the connector uploads them
 * afterwards against the visual IDs returned by the server.
 */
export const mapFormToCalloutCreationInput = (values: CalloutFormValues, options: MapFormOptions): MapFormResult => {
  const framingType = framingChipToServer(values.framingChip);
  // A Tasks board is a POST-only callout regardless of the picked response chip —
  // the server requires `allowedTypes == [POST]` alongside `taskBoard`.
  // A framing that collects its own responses (a Form) takes neither, whatever
  // the response zone still holds — the selection has nowhere to go.
  const responsesExcluded = framingExcludesResponses(values.framingChip);
  const taskBoard = values.taskBoard && !responsesExcluded;
  const chosenResponseType = responsesExcluded ? 'none' : values.responseType;
  const responseType = taskBoard ? CalloutContributionType.Post : responseTypeToServer(chosenResponseType);
  // `values.tags` is already `string[]` from `TagsInput`. Dedup defensively.
  const tagsArray = Array.from(new Set(values.tags.map(t => t.trim()).filter(Boolean)));
  const hasResponseType = responseType !== undefined;

  const referencesData = values.referenceRows
    .filter(row => row.name.trim() && row.uri.trim())
    .map(row => ({
      name: row.name.trim(),
      uri: ensureHttps(row.uri),
      description: row.description?.trim() || undefined,
    }));

  // Settings: match MUI defaults (DefaultCalloutSettings) — `enabled: true`
  // with empty `allowedTypes` is the "no response type" shape that MUI ships
  // and the server treats as the permissive default. Sending `enabled: false`
  // with just framing (Whiteboard / MediaGallery) triggered server-side
  // rejection/loss of the framing entity.
  const contributionSettings = hasResponseType
    ? {
        enabled: allowedActorsToServer(values.allowedActors) !== CalloutAllowedActors.None,
        allowedTypes: [responseType],
        canAddContributions: allowedActorsToServer(values.allowedActors),
        commentsEnabled: chosenResponseType === 'post' ? values.contributionCommentsEnabled : true,
      }
    : {
        enabled: true,
        allowedTypes: [],
        canAddContributions: CalloutAllowedActors.Members,
        commentsEnabled: true,
      };

  // On CREATE, tags go in `framing.tags: string[]`. The server auto-creates
  // the default tagset; sending `framing.profile.tagsets` on create would
  // create a duplicate/conflict that the Whiteboard + MediaGallery framings
  // reject on the server.
  const callout: CalloutCreationInput = {
    framing: {
      type: framingType,
      profile: {
        displayName: values.title.trim(),
        description: values.description || undefined,
        ...(referencesData.length > 0 ? { referencesData } : {}),
      },
      tags: tagsArray.length > 0 ? tagsArray : undefined,
    },
    settings: {
      visibility: options.visibility,
      framing: {
        commentsEnabled: values.framingCommentsEnabled,
        // Contributor-collection config travels in the framing settings only for
        // the CONTRIBUTORS framing (feature 008). Healed so the persisted config
        // always satisfies the server invariants (default type ∈ types; map only
        // when a locatable type remains).
        ...(framingType === CalloutFramingType.Contributors
          ? { contributors: contributorCollectionToServer(values.contributorCollection) }
          : {}),
        // Selection settings (feature 025) — sent for BOTH collection kinds.
        // AUTO is the server default, but sending it explicitly keeps payloads
        // consistent. A template cannot hold a CUSTOM selection (the server rejects it:
        // no host space), so the template mappers in `calloutTemplateMapper.ts` reset it
        // to AUTO with no ids before calling this mapper (FR-006).
        ...(framingType === CalloutFramingType.Contributors || framingType === CalloutFramingType.Spaces
          ? {
              selection: {
                mode: values.selectionMode === 'custom' ? CalloutSelectionMode.Custom : CalloutSelectionMode.Auto,
                selectedIds: values.selectedIds,
              },
            }
          : {}),
        // Card variant — SPACES only. The server rejects this block on
        // every other framing, Contributors included, so this does NOT reuse the
        // `Contributors || Spaces` condition above.
        ...(framingType === CalloutFramingType.Spaces
          ? { spaces: { cardVariant: cardVariantToServer(values.cardVariant) } }
          : {}),
      },
      contribution: contributionSettings,
    },
    sendNotification: values.notifyMembers && options.visibility !== CalloutVisibility.Draft,
  };

  // Tasks board: when the form carries explicit columns (a board template was
  // applied), send them so the new board reproduces the template's column set;
  // otherwise send an empty input so the server seeds the default columns.
  if (taskBoard) {
    const columns = values.taskBoardColumns.map(column => column.trim()).filter(Boolean);
    callout.taskBoard = columns.length > 0 ? { columns } : {};
  }

  // Contribution defaults carry Markdown or a source whiteboard id only. The server owns the
  // canonical whiteboard snapshot and media re-home; Yjs bytes never cross this mutation.
  if (hasResponseType) {
    const defaults = values.contributionDefaults;
    const isPostOrMemoResponse = chosenResponseType === 'post' || chosenResponseType === 'memo';
    const defaultDisplayName = defaults.defaultDisplayName.trim() || undefined;
    const postDescription = isPostOrMemoResponse ? defaults.postDescription.trim() || undefined : undefined;
    const draftWhiteboardID = chosenResponseType === 'whiteboard' ? defaults.whiteboardDraft?.whiteboardID : undefined;
    const sourceWhiteboardID =
      chosenResponseType === 'whiteboard' && !draftWhiteboardID ? defaults.sourceWhiteboardId : undefined;
    const sourceCalloutID =
      chosenResponseType === 'whiteboard' && !draftWhiteboardID ? defaults.sourceCalloutId : undefined;
    if (defaultDisplayName || postDescription || draftWhiteboardID || sourceWhiteboardID || sourceCalloutID) {
      callout.contributionDefaults = {
        defaultDisplayName,
        postDescription,
        draftWhiteboardID,
        sourceWhiteboardID,
        sourceCalloutID,
      };
    }
  }

  // Pre-populate link contributions (spec D19, US8) — create mode only.
  if (chosenResponseType === 'link') {
    const rows = values.prePopulateLinkRows
      .filter(r => r.url.trim() && r.title.trim())
      .map(r => ({
        type: CalloutContributionType.Link,
        link: {
          uri: ensureHttps(r.url),
          profile: {
            displayName: r.title.trim(),
            description: r.description?.trim() || undefined,
          },
        },
      }));
    if (rows.length > 0) callout.contributions = rows;
  }

  // Framing-specific branches. The new whiteboard always starts from a draft or a
  // source whiteboard, and the server copies that whiteboard's CARD and PREVIEW
  // visuals, so no preview is uploaded after create.
  if (framingType === CalloutFramingType.Whiteboard) {
    callout.framing.whiteboard = {
      draftWhiteboardID: values.framingWhiteboardDraft?.whiteboardID,
      sourceWhiteboardID: values.framingWhiteboardDraft ? undefined : values.editMeta?.whiteboardId,
      profile: { displayName: values.title.trim() || options.whiteboardFallbackDisplayName },
      previewSettings: values.whiteboardPreviewSettings,
    };
  }

  if (framingType === CalloutFramingType.Memo) {
    callout.framing.memo = {
      // Match MUI: send undefined rather than empty string when the user hasn't
      // typed anything — the server normalizes both but undefined is the
      // canonical shape from CalloutFormFramingSettings.
      markdown: values.memoMarkdown.trim() ? values.memoMarkdown : undefined,
      profile: { displayName: values.title.trim() || options.whiteboardFallbackDisplayName },
    };
  }

  // Media-gallery framing: nothing to set here. The server auto-creates the
  // MediaGallery entity when `framing.type === MediaGallery` and returns its
  // id; the connector uploads the selected files post-save via
  // `useUploadMediaGalleryVisuals`. (MUI's CreateCalloutDialog destructures
  // `mediaGallery` out of the framing before sending — same effect.)

  if (framingType === CalloutFramingType.Link && values.linkUrl) {
    const linkUri = ensureHttps(values.linkUrl);
    callout.framing.link = {
      uri: linkUri,
      profile: { displayName: values.linkDisplayName.trim() || linkUri },
    };
  }

  // Collabora document framing has three creation paths. The branch order below IS the
  // mutual-exclusion rule when two of them hold a value at once (spec 085 §6 D13) —
  // precedence, not clearing. Abandoning a path is the connector's job: it drops the
  // staged file and the carried source id when the framing chip leaves 'document' or a
  // blank-create card is picked, because an unreachable value here would otherwise win
  // silently over what the user last chose. The three paths:
  //   - Upload: always send `{}` plus the `file` separately to
  //     `handleCreateCallout`. The post title and the document's own name
  //     are independent — the server always derives the document's name
  //     from the uploaded file. `documentType` is server-derived from the
  //     file's sniffed MIME and MUST NOT be sent.
  //   - Copy: `editMeta.collaboraDocumentId` is set by `loadCalloutTemplateFormValues` when a
  //     Callout template is applied. Send only `sourceCollaboraDocumentID`; displayName,
  //     documentType and MIME are inherited from the source server-side.
  //   - Blank-create: send `{ displayName, documentType }` and no `file`.
  // There is no edit-time counterpart on any branch; the document body is
  // edited through the Collabora overlay against the already-created document.
  if (framingType === CalloutFramingType.CollaboraDocument) {
    const postTitle = values.title.trim() || options.collaboraFallbackDisplayName;
    if (values.collaboraUploadFile) {
      callout.framing.collaboraDocument = {};
    } else if (values.editMeta?.collaboraDocumentId) {
      callout.framing.collaboraDocument = { sourceCollaboraDocumentID: values.editMeta.collaboraDocumentId };
    } else {
      callout.framing.collaboraDocument = {
        displayName: postTitle,
        documentType: values.collaboraDocumentType,
      };
    }
  }

  if (framingType === CalloutFramingType.Poll && values.pollQuestion) {
    callout.framing.poll = {
      title: values.pollQuestion,
      options: values.pollOptions.filter(o => o.text.trim()).map(o => o.text.trim()),
      settings: {
        allowContributorsAddOptions: values.pollAllowCustomOptions,
        minResponses: 1,
        maxResponses: values.pollAllowMultiple ? 0 : 1,
        resultsVisibility: values.pollHideResultsUntilVoted
          ? PollResultsVisibility.Hidden
          : PollResultsVisibility.Visible,
        resultsDetail: values.pollShowVoterAvatars ? PollResultsDetail.Full : PollResultsDetail.Count,
      },
    };
  }

  if (framingType === CalloutFramingType.Form) {
    callout.framing.form = mapFormValuesToCreateInput({
      title: values.formTitle,
      description: values.formDescription,
      questions: values.formQuestions,
      settings: values.formSettings,
    });
  }

  return {
    input: callout,
    collaboraUploadFile:
      framingType === CalloutFramingType.CollaboraDocument && values.collaboraUploadFile
        ? values.collaboraUploadFile
        : undefined,
  };
};

/** Re-exported for the connector's type-only usage. */
export type { CalloutCreationType };
