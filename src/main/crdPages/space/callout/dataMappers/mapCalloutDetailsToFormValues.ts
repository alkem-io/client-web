import {
  CalloutContributionType,
  CalloutFramingType,
  CalloutSelectionMode,
  PollResultsDetail,
  PollResultsVisibility,
} from '@/core/apollo/generated/graphql-schema';
import type { CalloutDetailsModel } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import { DefaultWhiteboardPreviewSettings } from '@/domain/collaboration/whiteboard/WhiteboardPreviewSettings/WhiteboardPreviewSettingsModel';
import {
  formHeaderFromServer,
  formQuestionsFromServer,
  formSettingsFromServer,
} from '@/main/crdPages/space/callout/calloutFormDefinitionMapper';
import { allowedActorsFromServer } from '@/main/crdPages/space/callout/calloutFormMapper';
import { contributorCollectionFromServer } from '@/main/crdPages/space/callout/contributorCollectionMapper';
import { cardVariantFromServer } from '@/main/crdPages/space/callout/spaceCollectionCardVariant';
import type { CalloutFormValues, FramingChip, ResponseType } from '@/main/crdPages/space/hooks/useCrdCalloutForm';

const FRAMING_TYPE_TO_CHIP: Record<CalloutFramingType, FramingChip> = {
  [CalloutFramingType.None]: 'none',
  [CalloutFramingType.Whiteboard]: 'whiteboard',
  [CalloutFramingType.Memo]: 'memo',
  [CalloutFramingType.CollaboraDocument]: 'document',
  [CalloutFramingType.Link]: 'cta',
  [CalloutFramingType.MediaGallery]: 'image',
  [CalloutFramingType.Poll]: 'poll',
  [CalloutFramingType.Contributors]: 'contributors',
  [CalloutFramingType.Spaces]: 'spaces',
  [CalloutFramingType.Form]: 'form',
};

// Documents are framing-only in P1 — no `document` response type. Existing
// callouts with `CalloutContributionType.CollaboraDocument` in `allowedTypes`
// (provisioned during the Documents MVP before this iteration) collapse to
// `'none'` on prefill, since the response surface no longer renders them.
const CONTRIBUTION_TYPE_TO_RESPONSE: Record<CalloutContributionType, ResponseType | 'none'> = {
  [CalloutContributionType.Link]: 'link',
  [CalloutContributionType.Post]: 'post',
  [CalloutContributionType.Memo]: 'memo',
  [CalloutContributionType.Whiteboard]: 'whiteboard',
  [CalloutContributionType.CollaboraDocument]: 'none',
};

/**
 * The same prefill from the page's native callout model, for "Save as template": the native server serves no
 * CalloutContent (it answers 422), so the save-as dialog fills from the callout the page already holds, through this
 * mapper's tables and helpers. Every field calloutEditsToPostUpdate compares is filled, so an untouched field sends
 * nothing and an edited one carries over; the memo body comes along when the page holds it, and the framing memo and
 * whiteboard ids let an opened framing draft copy the live content instead of starting blank.
 */
export const mapCalloutModelToFormValues = (callout: CalloutDetailsModel): Partial<CalloutFormValues> => {
  const { framing, settings, contributionDefaults } = callout;
  const firstAllowedType = settings.contribution.allowedTypes[0];
  return {
    title: framing.profile.displayName,
    description: framing.profile.description ?? '',
    tags: framing.profile.tagset?.tags ?? [],
    framingChip: FRAMING_TYPE_TO_CHIP[framing.type],
    framingCommentsEnabled: settings.framing.commentsEnabled,
    // Contributor-collection config prefill (feature 008); the default (all types) when not a contributors framing.
    contributorCollection: contributorCollectionFromServer(settings.framing.contributors),
    cardVariant: cardVariantFromServer(settings.framing.spaces?.cardVariant),
    linkUrl: framing.link?.uri ?? '',
    linkDisplayName: framing.link?.profile.displayName ?? '',
    pollQuestion: framing.poll?.title ?? '',
    memoMarkdown: framing.memo?.markdown ?? '',
    responseType: firstAllowedType ? (CONTRIBUTION_TYPE_TO_RESPONSE[firstAllowedType] ?? 'none') : 'none',
    allowedActors: allowedActorsFromServer(settings.contribution.canAddContributions),
    contributionCommentsEnabled: settings.contribution.commentsEnabled,
    contributionDefaults: {
      defaultDisplayName: contributionDefaults.defaultDisplayName ?? '',
      postDescription: contributionDefaults.postDescription ?? '',
      whiteboardContentAvailable: contributionDefaults.whiteboardContentAvailable ?? false,
    },
    prePopulateLinkRows: [],
    referenceRows:
      framing.profile.references?.map(r => ({
        id: r.id,
        name: r.name,
        uri: r.uri,
        description: r.description ?? '',
      })) ?? [],
    notifyMembers: false,
    editMeta: {
      framingProfileId: framing.profile.id,
      originalReferenceIds: framing.profile.references?.map(r => r.id) ?? [],
      memoId: framing.memo?.id,
      whiteboardId: framing.whiteboard?.id,
    },
  };
};

/**
 * The edit dialog's prefill from the page's native callout model: the native server serves no CalloutContent (it
 * answers 422). The save-as fields above, plus what the edit form reads beside them: poll options and settings,
 * the form definition, the gallery, the whiteboard preview crop and the editMeta ids; memo and whiteboard content stay in their own editors, as on the legacy edit prefill.
 */
export const mapCalloutModelToEditFormValues = (callout: CalloutDetailsModel): Partial<CalloutFormValues> => {
  const { framing } = callout;
  return {
    ...mapCalloutModelToFormValues(callout),
    memoMarkdown: '',
    pollOptions: framing.poll
      ? [...framing.poll.options].sort((a, b) => a.sortOrder - b.sortOrder).map(o => ({ id: o.id, text: o.text }))
      : [],
    pollAllowMultiple: framing.poll ? framing.poll.settings.maxResponses !== 1 : false,
    pollAllowCustomOptions: framing.poll?.settings.allowContributorsAddOptions ?? false,
    pollHideResultsUntilVoted: framing.poll?.settings.resultsVisibility === PollResultsVisibility.Hidden,
    pollShowVoterAvatars: framing.poll?.settings.resultsDetail !== PollResultsDetail.Count,
    // A custom selection opens with its stored items (legacy prefill, feature 025); absent selection ⇒ AUTO.
    selectionMode: callout.settings.framing.selection?.mode === CalloutSelectionMode.Custom ? 'custom' : 'auto',
    selectedIds: callout.settings.framing.selection?.selectedIds ?? [],
    ...(framing.form
      ? {
          ...formHeaderFromServer(framing.form),
          formQuestions: formQuestionsFromServer(framing.form),
          formSettings: formSettingsFromServer(framing.form.settings),
        }
      : {}),
    whiteboardPreviewImages: [],
    whiteboardPreviewSettings: framing.whiteboard?.previewSettings ?? DefaultWhiteboardPreviewSettings,
    whiteboardConfigured: framing.type === CalloutFramingType.Whiteboard,
    mediaGalleryVisuals:
      framing.mediaGallery?.visuals?.map(v => ({
        id: v.id,
        uri: v.uri,
        altText: v.alternativeText,
        sortOrder: v.sortOrder,
      })) ?? [],
    editMeta: {
      framingLinkId: framing.link?.id,
      pollId: framing.poll?.id,
      formId: framing.form?.id,
      memoId: framing.memo?.id,
      whiteboardId: framing.whiteboard?.id,
      framingProfileId: framing.profile.id,
      originalReferenceIds: framing.profile.references?.map(r => r.id) ?? [],
    },
  };
};
