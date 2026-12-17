import { v4 as uuid } from 'uuid';
import {
  CalloutAllowedActors,
  CalloutContributionType,
  CalloutFormResponseMode,
  CalloutFormResponseVisibility,
  CalloutFormState,
  CalloutFramingType,
  CollaboraDocumentType,
} from '@/core/apollo/generated/graphql-schema';
import { DocType } from '@/core/apollo/generated-v2/graphql-schema';
import type { CalloutCreationType } from './useCalloutCreation';

type Json = Record<string, unknown>;

// Wire values are the lower-cased legacy enum values (server post_kind / core.poll_option schemas).
const lower = (value: string | undefined) => value?.toLowerCase().replace('_', '-');
const RESPONSE_TYPES: Record<CalloutContributionType, string> = {
  [CalloutContributionType.Post]: 'post',
  [CalloutContributionType.Link]: 'link',
  [CalloutContributionType.Whiteboard]: 'whiteboard',
  [CalloutContributionType.Memo]: 'memo',
  [CalloutContributionType.CollaboraDocument]: 'collabora_document',
};

export const OFFICE_DOC_TYPE: Record<CollaboraDocumentType, DocType> = {
  [CollaboraDocumentType.Wordprocessing]: DocType.OfficeText,
  [CollaboraDocumentType.Spreadsheet]: DocType.OfficeSheet,
  [CollaboraDocumentType.Presentation]: DocType.OfficeSlides,
  [CollaboraDocumentType.Drawing]: DocType.OfficeDrawing,
  [CollaboraDocumentType.Pdf]: DocType.Pdf,
};

const documentNode = (role: string, displayName: string, docType: string, engine = 'yjs') => ({
  key: role,
  parent: 'post',
  type: 'document',
  profile: { display_name: displayName },
  attributes: [],
  data: { doc_type: docType, engine, role, has_content: false },
});
// A draft the client already holds becomes the post's document (server content_create.go writePostBlueprintDocuments).
const adoptNode = (role: string, draft: string) => ({
  key: role,
  parent: 'post',
  type: 'document',
  adopt: draft,
  role: role.toUpperCase(),
});

/**
 * The createPost blueprint (server content_create.go postBlueprint) of a callout the create dialog submits, and the
 * fields no create carrier takes: those the caller shows as not available yet, never dropped silently. A content or
 * response-default draft the caller made (a copied source, or an office file imported by useOfficeDocumentImport) is
 * adopted as that document.
 */
export const calloutBlueprint = (
  callout: CalloutCreationType,
  drafts?: { content?: string; responseDefault?: string }
) => {
  const { framing, settings, contributionDefaults: defaults } = callout;
  const contribution = settings?.contribution;
  const unsupported: string[] = [];
  const data: Json = { settings: {}, response_policy: {} };
  const nodes: Json[] = [];
  const choiceSets: Json[] = [];
  const references: Json[] = [];
  const links: Json[] = [];
  const responseDefaults: Json = { display_name: defaults?.defaultDisplayName, description: defaults?.postDescription };
  const policy: Json = {};
  const responseTypes = contribution?.allowedTypes ?? [];
  data.allowed_response_types = responseTypes.map(type => RESPONSE_TYPES[type]);
  const selected = settings?.framing?.selection?.selectedIds ?? [];
  const selection = settings?.framing?.selection && { mode: lower(settings.framing.selection.mode) };

  switch (framing.type) {
    case CalloutFramingType.Whiteboard: {
      data.content_kind = 'document';
      const framingDraft = drafts?.content ?? framing.whiteboard?.draftWhiteboardID;
      if (framing.whiteboard?.sourceWhiteboardID && !framingDraft)
        unsupported.push('framing.whiteboard.sourceWhiteboardID');
      nodes.push(
        framingDraft
          ? adoptNode('content', framingDraft)
          : documentNode(
              'content',
              framing.whiteboard?.profile?.displayName ?? framing.profile.displayName,
              'excalidraw'
            )
      );
      break;
    }
    case CalloutFramingType.Memo:
      data.content_kind = 'document';
      nodes.push(
        drafts?.content
          ? adoptNode('content', drafts.content)
          : documentNode('content', framing.memo?.profile?.displayName ?? framing.profile.displayName, 'richtext')
      );
      break;
    case CalloutFramingType.CollaboraDocument: {
      data.content_kind = 'document';
      const doc = framing.collaboraDocument;
      if (doc?.sourceCollaboraDocumentID && !drafts?.content)
        unsupported.push('framing.collaboraDocument.sourceCollaboraDocumentID');
      nodes.push(
        drafts?.content
          ? adoptNode('content', drafts.content)
          : documentNode(
              'content',
              doc?.displayName ?? framing.profile.displayName,
              OFFICE_DOC_TYPE[doc?.documentType ?? CollaboraDocumentType.Wordprocessing].toLowerCase(),
              'wopi'
            )
      );
      break;
    }
    case CalloutFramingType.MediaGallery:
      data.content_kind = 'gallery';
      break;
    case CalloutFramingType.Poll: {
      data.content_kind = 'poll';
      const poll = framing.poll;
      const pollSettings = poll?.settings;
      choiceSets.push({
        key: 'options',
        owner: 'post',
        type: 'core.poll_option',
        name: 'default',
        settings: {
          question: poll?.title,
          min: pollSettings?.minResponses,
          max: pollSettings?.maxResponses,
          allow_add: pollSettings?.allowContributorsAddOptions,
          results_visibility: lower(pollSettings?.resultsVisibility),
          results_detail: lower(pollSettings?.resultsDetail),
        },
        values: (poll?.options ?? []).map((value, index) => ({
          key: `o${index}`,
          value,
          sort_order: index,
          settings: {},
        })),
      });
      break;
    }
    case CalloutFramingType.Form: {
      data.content_kind = 'form';
      const form = framing.form;
      const formSettings = form?.settings;
      const ordinary = Object.values(responseDefaults).some(value => value !== undefined)
        ? { ...responseDefaults }
        : undefined;
      Object.assign(responseDefaults, {
        ordinary,
        title: form?.title,
        description: form?.description,
        default_collapsed: formSettings?.defaultCollapsed,
        questions: form?.questions.map(question => ({
          id: uuid(),
          prompt: question.prompt,
          type: question.type.toLowerCase(),
          required: question.required,
          explanation: question.explanation,
          options: question.options?.map(option => ({ id: uuid(), label: option.label })),
        })),
        display_name: undefined,
      });
      Object.assign(policy, {
        read: formSettings?.visibility === CalloutFormResponseVisibility.Members ? 'all' : 'admins',
        max_per_contributor: formSettings?.responseMode === CalloutFormResponseMode.Multiple ? null : 1,
        accept_new: formSettings?.state !== CalloutFormState.Closed,
      });
      break;
    }
    case CalloutFramingType.Contributors: {
      data.content_kind = 'contributors';
      const collection = settings?.framing?.contributors;
      data.settings = {
        types: collection?.contributorTypes.map(type => type.toLowerCase()),
        default_type: lower(collection?.defaultContributorType),
        view: lower(collection?.defaultView),
        // Absent for an automatic view: the server refuses null for an object attribute.
        ...(collection?.mapView ? { map: collection.mapView } : {}),
        selection,
      };
      break;
    }
    case CalloutFramingType.Spaces:
      data.content_kind = 'spaces';
      data.settings = { card_variant: lower(settings?.framing?.spaces?.cardVariant), selection };
      break;
    case CalloutFramingType.Link:
      // A cta post has exactly one link, of the cta role (post_kind cta), named as declared (core.link_role).
      data.content_kind = 'cta';
      if (framing.link) {
        links.push({ owner: 'post', role: 'cta', uri: framing.link.uri, title: framing.link.profile.displayName });
      }
      break;
    default:
      data.content_kind = 'text';
  }
  if (selection?.mode === 'custom') {
    for (const id of selected) references.push({ owner: 'post', role: 'item', target: { external: id } });
  }

  if (callout.taskBoard) {
    data.board_framing = data.content_kind;
    data.content_kind = 'task_board';
    // The form's Tasks chip makes a posted-card board. Other native callers can omit the list for tasks.
    if (callout.taskBoard.cardType) data.allowed_response_types = [callout.taskBoard.cardType];
    else if (!contribution?.allowedTypes) delete data.allowed_response_types;
  }
  const columns = callout.taskBoard?.columns ?? [];
  if (columns.length > 0) {
    choiceSets.push({
      key: 'columns',
      owner: 'post',
      type: 'core.stage',
      settings: {},
      values: columns.map((value, index) => ({
        key: `c${index}`,
        value,
        sort_order: index,
        settings: { wip_limit: null },
      })),
    });
  }
  const formFraming = framing.type === CalloutFramingType.Form;
  if (responseTypes.length > 0) {
    const actors = contribution?.canAddContributions;
    const ordinary = {
      accept_new: actors !== CalloutAllowedActors.None && contribution?.enabled !== false,
      ...(actors !== CalloutAllowedActors.None && {
        who: actors === CalloutAllowedActors.Admins ? 'admins' : 'members',
      }),
      comments_on_responses: contribution?.commentsEnabled,
      ...(contribution?.allowedDocumentTypes && { allowed_document_types: contribution.allowedDocumentTypes }),
    };
    if (formFraming) policy.ordinary = ordinary;
    else Object.assign(policy, ordinary);
    const defaultDraft = drafts?.responseDefault ?? defaults?.draftWhiteboardID;
    if (defaultDraft) nodes.push(adoptNode('response_default', defaultDraft));
    if (!defaultDraft && (defaults?.sourceWhiteboardID || defaults?.sourceCalloutID))
      unsupported.push('contributionDefaults.sourceWhiteboardID');
  }
  data.response_policy = policy;
  if (Object.values(responseDefaults).some(value => value !== undefined)) data.response_defaults = responseDefaults;
  if (settings?.framing?.commentsEnabled !== undefined) data.comments_enabled = settings.framing.commentsEnabled;

  const root = {
    key: 'post',
    parent: null,
    type: 'post',
    data,
    profile: { display_name: framing.profile.displayName, description: framing.profile.description },
    attributes: [],
  };
  const blueprint = {
    v: 1,
    root: 'post',
    nodes: [root, ...nodes],
    choiceSets,
    labels: [],
    references,
    links,
    defaults: [],
    files: [],
    assets: {},
    artifacts: {},
    bindings: { assets: {}, documents: {} },
  };
  return { blueprint, unsupported, post: data };
};
