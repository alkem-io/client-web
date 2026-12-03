import { isEqual } from 'lodash-es';
import { CalloutAllowedActors } from '@/core/apollo/generated/graphql-schema';
import { allowedActorsToServer } from '@/main/crdPages/space/callout/calloutFormMapper';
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
  const source = defaults.whiteboardDraft?.whiteboardID ?? defaults.sourceWhiteboardId;
  const document =
    whiteboard && source && source !== (before.whiteboardDraft?.whiteboardID ?? before.sourceWhiteboardId)
      ? { document: { docType: 'EXCALIDRAW', sourceDocument: source } }
      : whiteboard && defaults.clearWhiteboardContent && !before.clearWhiteboardContent
        ? { document: null }
        : {};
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
    const responseDefaults = { ...(whiteboard && !textEdited ? {} : textDefaults), ...document };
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
