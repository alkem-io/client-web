import { isEqual } from 'lodash-es';
import { CalloutAllowedActors, CalloutVisibility } from '@/core/apollo/generated/graphql-schema';
import { fileIdFromUrl } from '@/crd/lib/utils';
import {
  calloutBlueprint,
  OFFICE_DOC_TYPE,
} from '@/domain/collaboration/calloutsSet/useCalloutCreation/calloutBlueprint';
import { allowedActorsToServer, mapFormToCalloutCreationInput } from '@/main/crdPages/space/callout/calloutFormMapper';
import type { CalloutFormValues } from '@/main/crdPages/space/hooks/useCrdCalloutForm';

/** The native updatePost arguments (posts.graphql:81) a captured callout's save-dialog edits become. */
export type CapturedCalloutEdit = {
  about?: { displayName?: string; description?: string };
  tags?: string[];
  commentsEnabled?: boolean;
  settings?: Record<string, unknown>;
  content?: Record<string, unknown>;
  responsePolicy?: Record<string, unknown>;
  responseDefaults?: Record<string, unknown>;
};

const CONTRIBUTOR_TYPE = {
  user: 'user',
  organization: 'organization',
  virtualContributor: 'virtual_contributor',
} as const;

// Not template content: the dialog's create-time notification switch.
const IGNORED = new Set<keyof CalloutFormValues>(['notifyMembers']);

// Omission keeps the captured default. A changed draft or an explicit clear edits the document slot.
function responseDefaultDocument(values: CalloutFormValues, initial: CalloutFormValues) {
  if (values.responseType !== 'whiteboard') return {};
  const defaults = values.contributionDefaults;
  const before = initial.responseType === 'whiteboard' ? initial.contributionDefaults : undefined;
  if (defaults.clearWhiteboardContent && !before?.clearWhiteboardContent) return { document: null };
  const source = defaults.whiteboardDraft?.whiteboardID ?? defaults.sourceWhiteboardId;
  const previous = before?.whiteboardDraft?.whiteboardID ?? before?.sourceWhiteboardId;
  return source && source !== previous ? { document: { docType: 'EXCALIDRAW', sourceDocument: source } } : {};
}

/**
 * Maps the save dialog's edits onto the captured body post (USER 2026-12-03, "Keep it editable": text, settings and
 * response options carry over). Each JSON follows the server's declared shape: settings the post kind's schema
 * (post_kind contributors/spaces), content its edit_schema (cta {uri, title}, poll {question}), the response policy
 * entity_type/post.response_policy, response defaults {display_name, description} (kind.ValidatePostResponseDefaults);
 * an edited whiteboard (framing or response default) is the copy of its draft into the document slot. `unsaved` lists
 * the edited fields no updatePost argument carries (framing or response kind changes, poll options, form definitions,
 * gallery and references), shown to the user, never dropped silently.
 */
export const calloutEditsToPostUpdate = (
  values: CalloutFormValues,
  initial: CalloutFormValues
): { edit: CapturedCalloutEdit; unsaved: (keyof CalloutFormValues)[] } => {
  const edited = (key: keyof CalloutFormValues) => !isEqual(values[key], initial[key]);
  const written = new Set<keyof CalloutFormValues>();
  const take = (key: keyof CalloutFormValues) => {
    written.add(key);
    return edited(key);
  };
  const edit: CapturedCalloutEdit = {};
  const about = {
    ...(take('title') ? { displayName: values.title } : {}),
    ...(take('description') ? { description: values.description } : {}),
  };
  if (Object.keys(about).length > 0) edit.about = about;
  if (take('tags')) edit.tags = values.tags;
  if (take('framingCommentsEnabled')) edit.commentsEnabled = values.framingCommentsEnabled;

  const policy: Record<string, unknown> = {};
  if (take('allowedActors')) {
    const actors = allowedActorsToServer(values.allowedActors);
    if (actors === CalloutAllowedActors.None) policy.accept_new = false;
    else
      Object.assign(policy, { accept_new: true, who: actors === CalloutAllowedActors.Admins ? 'admins' : 'members' });
  }
  if (take('contributionCommentsEnabled')) policy.comments_on_responses = values.contributionCommentsEnabled;
  if (Object.keys(policy).length > 0) edit.responsePolicy = policy;

  const defaults = values.contributionDefaults;
  const before = initial.contributionDefaults;
  const textDefaults = { display_name: defaults.defaultDisplayName, description: defaults.postDescription };
  const textEdited =
    defaults.defaultDisplayName !== before.defaultDisplayName || defaults.postDescription !== before.postDescription;
  // A whiteboard default is the post's RESPONSE_DEFAULT document: a draft or chosen whiteboard is copied into it and a
  // cleared one removed (server post_update.go takePostDocumentEdits, e363757dc).
  const whiteboard = values.responseType === 'whiteboard';
  // The defaults without the fields this edit carries: anything else edited stays unsaved.
  const unwritten = (fields: typeof defaults) => ({
    ...fields,
    defaultDisplayName: '',
    postDescription: '',
    ...(whiteboard
      ? {
          whiteboardDraft: undefined,
          sourceWhiteboardId: undefined,
          clearWhiteboardContent: undefined,
          whiteboardContentAvailable: false,
        }
      : {}),
  });
  if (
    edited('contributionDefaults') &&
    isEqual(unwritten(defaults), unwritten(before)) &&
    (values.responseType === 'post' || values.responseType === 'link' || whiteboard)
  ) {
    written.add('contributionDefaults');
    const responseDefaults = {
      ...(whiteboard && !textEdited ? {} : textDefaults),
      ...responseDefaultDocument(values, initial),
    };
    if (Object.keys(responseDefaults).length > 0) edit.responseDefaults = responseDefaults;
  }

  if (values.framingChip === initial.framingChip) {
    if (values.framingChip === 'contributors' && take('contributorCollection')) {
      const collection = values.contributorCollection;
      edit.settings = {
        types: collection.types.map(type => CONTRIBUTOR_TYPE[type]),
        default_type: CONTRIBUTOR_TYPE[collection.defaultType],
        view: collection.defaultView,
        ...(collection.mapView ? { map: collection.mapView } : {}),
      };
    }
    if (values.framingChip === 'spaces' && take('cardVariant')) edit.settings = { card_variant: values.cardVariant };
    if (values.framingChip === 'cta' && (edited('linkUrl') || edited('linkDisplayName'))) {
      written.add('linkUrl').add('linkDisplayName');
      edit.content = { uri: values.linkUrl, title: values.linkDisplayName || null };
    }
    if (values.framingChip === 'poll' && take('pollQuestion')) edit.content = { question: values.pollQuestion };
    if (values.framingChip === 'whiteboard' && take('framingWhiteboardDraft') && values.framingWhiteboardDraft) {
      edit.content = {
        document: { docType: 'EXCALIDRAW', sourceDocument: values.framingWhiteboardDraft.whiteboardID },
      };
    }
  }

  const unsaved = (Object.keys(values) as (keyof CalloutFormValues)[]).filter(
    key => edited(key) && !written.has(key) && !IGNORED.has(key)
  );
  return { edit, unsaved };
};

/**
 * Save-as edits no updatePost argument carries. A task board keeps its kind when its framing is cleared, so the server
 * sees no framing change and keeps the document: report it instead of dropping it silently.
 */
export const capturedTemplateUnsaved = (
  values: CalloutFormValues,
  initial: CalloutFormValues
): (keyof CalloutFormValues)[] =>
  values.taskBoard && initial.taskBoard && values.framingChip === 'none' && initial.framingChip !== 'none'
    ? ['framingChip']
    : [];

/** Save-as edits reuse the creation form's encodings, but send only the carriers the user edited. */
export const capturedTemplatePostUpdate = async (
  values: CalloutFormValues,
  initial: CalloutFormValues,
  upload: {
    gallery: (file: File) => Promise<string>;
    office: (file: File) => Promise<string>;
  }
): Promise<CapturedCalloutEdit> => {
  const changed = (...keys: (keyof CalloutFormValues)[]) => keys.some(key => !isEqual(values[key], initial[key]));
  const framingChanged = changed('framingChip');
  const { edit } = calloutEditsToPostUpdate(values, initial);
  const { input } = mapFormToCalloutCreationInput(values, {
    visibility: CalloutVisibility.Draft,
    whiteboardFallbackDisplayName: values.title,
    collaboraFallbackDisplayName: values.title,
  });
  const { blueprint, post: data } = calloutBlueprint(input);
  const body: Record<string, unknown> = {};
  if (framingChanged) body.kind = data.content_kind;
  const content = { ...edit.content };

  if (
    values.framingChip === 'poll' &&
    (framingChanged ||
      changed(
        'pollQuestion',
        'pollOptions',
        'pollAllowMultiple',
        'pollAllowCustomOptions',
        'pollHideResultsUntilVoted',
        'pollShowVoterAvatars'
      ))
  ) {
    const poll = blueprint.choiceSets.find(set => set.type === 'core.poll_option');
    if (!poll) throw new Error('The template poll has no options');
    body.poll = { settings: poll.settings, values: poll.values };
    delete content.question;
  }
  if (values.framingChip === 'cta' && (framingChanged || changed('linkUrl', 'linkDisplayName'))) {
    body.cta = { uri: input.framing.link?.uri, title: input.framing.link?.profile.displayName };
    delete content.uri;
    delete content.title;
  }
  if (values.framingChip === 'image' && (framingChanged || changed('mediaGalleryVisuals'))) {
    body.gallery = await Promise.all(
      values.mediaGalleryVisuals.map(async visual => {
        const file = visual.file ? await upload.gallery(visual.file) : (visual.id ?? fileIdFromUrl(visual.uri));
        if (!file) throw new Error('The template image has no uploaded file');
        return { file, displayName: visual.file?.name, alt: visual.altText };
      })
    );
  }
  if (changed('referenceRows')) {
    body.links =
      input.framing.profile.referencesData?.map(({ name, uri = '', description }) => ({
        uri,
        title: name,
        description,
        file: fileIdFromUrl(uri),
      })) ?? [];
  }
  if (framingChanged && (values.framingChip === 'contributors' || values.framingChip === 'spaces')) {
    edit.settings = data.settings as Record<string, unknown>;
  }

  const displayName = values.title;
  if (
    (values.framingChip === 'whiteboard' || values.framingChip === 'memo') &&
    (framingChanged || changed('framingWhiteboardDraft'))
  ) {
    const draft = values.framingWhiteboardDraft;
    content.document = {
      docType: values.framingChip === 'memo' ? 'RICHTEXT' : 'EXCALIDRAW',
      displayName,
      sourceDocument: draft?.sourceKey.startsWith(`${values.framingChip}:`) ? draft.whiteboardID : undefined,
    };
  }
  if (
    values.framingChip === 'document' &&
    (framingChanged || changed('collaboraUploadFile', 'collaboraDocumentType'))
  ) {
    const sourceDocument = values.collaboraUploadFile ? await upload.office(values.collaboraUploadFile) : undefined;
    content.document = { docType: OFFICE_DOC_TYPE[values.collaboraDocumentType], displayName, sourceDocument };
  }

  const formChanged =
    values.framingChip === 'form' &&
    (framingChanged || changed('formTitle', 'formDescription', 'formQuestions', 'formSettings'));
  if (formChanged || (framingChanged && initial.framingChip === 'form') || changed('responseType')) {
    body.responses = {
      kind: values.framingChip === 'form' ? 'form_response' : (data.response_kind ?? null),
      policy: data.response_policy,
    };
    delete edit.responsePolicy;
    edit.responseDefaults = (data.response_defaults as Record<string, unknown> | undefined) ?? {};
  }
  const { defaultDisplayName, postDescription } = values.contributionDefaults;
  if (
    values.framingChip !== 'form' &&
    (changed('contributionDefaults') || changed('responseType')) &&
    ['post', 'memo', 'whiteboard'].includes(values.responseType)
  ) {
    edit.responseDefaults = {
      display_name: defaultDisplayName,
      description: postDescription,
      ...responseDefaultDocument(values, initial),
    };
  }
  if (Object.keys(body).length > 0) content.templateBody = body;
  if (Object.keys(content).length > 0) edit.content = content;
  else delete edit.content;
  return edit;
};
