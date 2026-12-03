/**
 * Pure mapping helper for **Callout templates** (T025): `calloutTemplateContentToFormValues`, a template's body post →
 * the CRD callout-form values (`CalloutFormValues`, from `useCrdCalloutForm`) when applying a template.
 *
 * No Apollo, no side effects.
 */

import { CalloutContributionType, type CollaboraDocumentType } from '@/core/apollo/generated/graphql-schema';
import type { PostBodyFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { EmptyWhiteboardString } from '@/domain/common/whiteboard/EmptyWhiteboard';
import { mapCalloutModelToEditFormValues } from '@/main/crdPages/space/callout/dataMappers/mapCalloutDetailsToFormValues';
import { mapPostToCallout } from '@/main/crdPages/space/dataMappers/calloutDataMapper';
import { nativeContributorCollection } from '@/main/crdPages/space/dataMappers/contributorCollectionDataMapper';
import type { CalloutFormValues, ResponseType } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import type { NativePostTemplate } from './settingsTemplates/settingsTemplateMappers';

// ---------------------------------------------------------------------------
// Loaded template content → editable form values (applying a template)
// ---------------------------------------------------------------------------

const CONTRIBUTION_TYPE_TO_RESPONSE: Record<CalloutContributionType, Exclude<ResponseType, 'none'>> = {
  [CalloutContributionType.Link]: 'link',
  [CalloutContributionType.Post]: 'post',
  [CalloutContributionType.Memo]: 'memo',
  [CalloutContributionType.Whiteboard]: 'whiteboard',
  [CalloutContributionType.CollaboraDocument]: 'document',
};

type PostContent = NonNullable<PostBodyFragment['content']>;
type ContentOf<K extends PostContent['__typename']> = Extract<PostContent, { __typename: K }> | null;

/**
 * A POST template's body post (Template.body, read with PostBody) → CRD callout-form values: the live-callout edit
 * prefill of the same post, plus what a template carries over (legacy 16f797efe calloutTemplateContentToFormValues).
 * The memo body is the framing memo's Markdown; a whiteboard starts as an empty placeholder with the server-rendered
 * preview (the server copies the drawing on create, #29); a board template restores board mode and its columns; the
 * response type includes office documents; the response whiteboard is available when the body has a RESPONSE_DEFAULT
 * whiteboard document; the office document is the copy source of the new callout's.
 */
export function calloutTemplateContentToFormValues(
  post: PostBodyFragment,
  { documents, memoMarkdown }: Pick<NativePostTemplate, 'documents' | 'memoMarkdown'>
): Partial<CalloutFormValues> {
  const callout = mapPostToCallout(post, []);
  const { framing, settings, contributionDefaults } = callout;
  const { editMeta, ...values } = mapCalloutModelToEditFormValues(callout);
  const board = post.contentKind === 'task_board' ? (post.content as ContentOf<'TaskBoardContent'>) : undefined;
  const spaces = post.contentKind === 'spaces' ? (post.content as ContentOf<'SpacesContent'>)?.settings : undefined;
  const firstAllowedType = settings.contribution.allowedTypes[0];
  const collaboraDocumentType = framing.collaboraDocument?.documentType;
  const visuals = framing.mediaGallery?.visuals ?? [];
  const { types, defaultType, defaultView, mapView } = nativeContributorCollection(post.content);

  return {
    ...values,
    contributorCollection: { types, defaultType, defaultView, mapView },
    cardVariant:
      (spaces as { card_variant?: string } | undefined)?.card_variant === 'expanded' ? 'expanded' : 'compact',
    memoMarkdown: memoMarkdown ?? '',
    whiteboardContent: EmptyWhiteboardString,
    whiteboardPreviewServerUrl: framing.whiteboard?.profile.preview?.uri || undefined,
    ...(collaboraDocumentType ? { collaboraDocumentType: collaboraDocumentType as CollaboraDocumentType } : {}),
    taskBoard: Boolean(board),
    taskBoardColumns: [...(board?.columns ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map(column => column.name),
    responseType: firstAllowedType ? CONTRIBUTION_TYPE_TO_RESPONSE[firstAllowedType] : 'none',
    contributionDefaults: {
      defaultDisplayName: contributionDefaults.defaultDisplayName ?? '',
      postDescription: contributionDefaults.postDescription ?? '',
      whiteboardContentAvailable: documents.some(
        doc => doc.role === 'RESPONSE_DEFAULT' && doc.docType === 'EXCALIDRAW'
      ),
      sourceCalloutId: post.id,
    },
    editMeta: editMeta && {
      ...editMeta,
      // The new callout's office document starts from a copy of the template's (spec 085 §6 D15).
      collaboraDocumentId: framing.collaboraDocument?.id,
      framingProfileTagsetId: framing.profile.tagset?.id,
      mediaGalleryId: framing.mediaGallery?.id,
      originalMediaGalleryVisualIds: visuals.map(visual => visual.id),
      originalMediaGallerySortOrders: Object.fromEntries(visuals.map(visual => [visual.id, visual.sortOrder ?? 0])),
    },
  };
}
