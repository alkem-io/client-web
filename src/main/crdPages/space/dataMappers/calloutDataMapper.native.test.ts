import { describe, expect, test } from 'vitest';
import {
  CalloutContributionType,
  CalloutFormQuestionType,
  CalloutFormResponseMode,
  CalloutFormResponseVisibility,
  CalloutFormState,
  CalloutFramingType,
  CalloutSelectionMode,
  CalloutVisibility,
  CollaboraDocumentType,
  PollResultsDetail,
  PollResultsVisibility,
  PollStatus,
  SpaceCollectionCardVariant,
  VisualType,
} from '@/core/apollo/generated/graphql-schema';
import {
  DocType,
  PollStatus as NativePollStatus,
  type PostCardFragment,
} from '@/core/apollo/generated-v2/graphql-schema';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import {
  mapCalloutModelToEditFormValues,
  mapCalloutModelToFormValues,
} from '../callout/dataMappers/mapCalloutDetailsToFormValues';
import { type CrdSpaceTranslator, mapCalloutDetailsToPostCard, mapPostToCallout } from './calloutDataMapper';
import { mapAnyContributionToCardData, mapResponseToCardData } from './contributionDataMapper';
import { nativePost, nativeResponse } from './nativePostFixtures.test-utils';
import { mapPostIndexRowsToListItems } from './postIndexDataMapper';

const t = ((key: string, options?: { count?: number }) =>
  options?.count === undefined ? key : `${key}:${options.count}`) as unknown as CrdSpaceTranslator;

const person = (id: string, displayName: string) => ({
  id,
  profile: { displayName, url: `/user/${id}`, avatar: { id, uri: `/api/files/${id}` } },
});

// The callout the legacy CalloutDetails query delivered for the same post (the legacy mapper's input).
const legacyCallout = (framing: Partial<CalloutDetailsModelExtended['framing']>, draft = false) =>
  ({
    id: 'p1',
    draft,
    publishedDate: new Date('2026-01-01T00:00:00.000Z'),
    publishedBy: person('user-2', 'Ben'),
    createdDate: new Date('2026-01-01T00:00:00.000Z'),
    createdBy: person('user-1', 'Ada'),
    comments: { id: 'room-1', messagesCount: 3, messages: [], vcInteractions: [] },
    settings: { framing: { commentsEnabled: true }, contribution: { allowedTypes: [] }, visibility: 'PUBLISHED' },
    framing: {
      type: CalloutFramingType.None,
      profile: {
        displayName: 'Post p1',
        description: 'Description',
        tagset: { tags: ['alpha'] },
        references: [{ id: 'l1', name: 'Spec', uri: 'https://example.org/spec', description: 'Read me' }],
      },
      ...framing,
    },
  }) as unknown as CalloutDetailsModelExtended;

const post = (overrides: Partial<PostCardFragment>) =>
  nativePost('p1', {
    room: {
      __typename: 'Room',
      can: { react: false, deleteAny: false },
      id: 'room-1',
      messageCount: 3,
    },
    links: [
      {
        __typename: 'Link',
        id: 'l1',
        title: 'Spec',
        description: 'Read me',
        uri: 'https://example.org/spec',
        sortOrder: 0,
        file: null,
      },
    ],
    ...overrides,
  });

const document = (docType: DocType, extra: object = {}) => ({
  __typename: 'DocumentContent' as const,
  document: {
    __typename: 'Document' as const,
    id: 'd1',
    docType,
    url: '/doc/d1',
    preview: null,
    about: { __typename: 'About' as const, displayName: 'Doc' },
    can: { __typename: 'DocumentCan' as const, read: true, edit: false, share: false },
    attestations: [],
    ...extra,
  },
});

const poll = {
  __typename: 'PollContent' as const,
  question: 'Which?',
  status: NativePollStatus.Open,
  deadline: null,
  settings: { min: 1, max: 2, allow_add: true, results_detail: 'percentage', results_visibility: 'total-only' },
  totalVotes: 3,
  myVotes: ['o1'],
  options: [
    {
      __typename: 'PollOption' as const,
      id: 'o1',
      value: 'A',
      sortOrder: 0,
      votes: 2,
      percentage: 67,
      mine: true,
      voters: null,
    },
    {
      __typename: 'PollOption' as const,
      id: 'o2',
      value: 'B',
      sortOrder: 1,
      votes: 1,
      percentage: 33,
      mine: false,
      voters: null,
    },
  ],
};

// One row per content kind (021 FR-008): native PostCard → the same PostCardData as the legacy callout.
const kinds: [string, Partial<PostCardFragment>, Partial<CalloutDetailsModelExtended['framing']>][] = [
  ['text', {}, {}],
  [
    'whiteboard',
    {
      contentKind: 'document',
      content: document(DocType.Excalidraw, { preview: { __typename: 'File', url: '/p.png' } }),
    },
    { type: CalloutFramingType.Whiteboard, whiteboard: { profile: { preview: { uri: '/p.png' } } } as never },
  ],
  [
    'memo',
    {
      contentKind: 'document',
      content: document(DocType.Richtext, {
        preview: { __typename: 'File', url: '/api/files/memo-preview' },
        attestations: [
          { __typename: 'Attestation', id: 'a1', status: 'valid' },
          { __typename: 'Attestation', id: 'a2', status: 'pending' },
        ],
      }),
    },
    { type: CalloutFramingType.Memo, memo: { id: 'd1', previewUrl: '/api/files/memo-preview', signedCopiesCount: 1 } },
  ],
  [
    'office',
    {
      contentKind: 'document',
      content: document(DocType.OfficeSheet, {
        preview: { __typename: 'File', url: '/api/files/office-sheet-preview' },
      }),
    },
    {
      type: CalloutFramingType.CollaboraDocument,
      collaboraDocument: {
        id: 'd1',
        documentType: CollaboraDocumentType.Spreadsheet,
        previewUrl: '/api/files/office-sheet-preview',
      },
    },
  ],
  [
    'cta',
    {
      contentKind: 'cta',
      content: {
        __typename: 'LinkContent',
        link: { __typename: 'Link', id: 'k1', uri: 'https://example.org', title: 'Go', description: null, file: null },
      },
    },
    { type: CalloutFramingType.Link, link: { id: 'k1', uri: 'https://example.org', profile: { displayName: 'Go' } } },
  ],
  [
    'gallery',
    {
      contentKind: 'gallery',
      content: {
        __typename: 'GalleryContent',
        images: [1, 2, 3, 4, 5].map(n => ({
          __typename: 'FileRef' as const,
          alt: `alt ${n}`,
          file: { __typename: 'File' as const, id: `f${n}`, url: `/f${n}.png`, mime: 'image/png' },
        })),
      },
    },
    {
      type: CalloutFramingType.MediaGallery,
      mediaGallery: {
        id: 'g1',
        visuals: [1, 2, 3, 4, 5].map(n => ({
          id: `f${n}`,
          uri: `/f${n}.png`,
          name: VisualType.MediaGalleryImage,
          alternativeText: `alt ${n}`,
          sortOrder: n,
        })),
      },
    },
  ],
  ['poll', { contentKind: 'poll', content: poll }, { type: CalloutFramingType.Poll }],
  ['event', { contentKind: 'event' }, {}],
  ['contributors', { contentKind: 'contributors' }, { type: CalloutFramingType.Contributors }],
  ['spaces', { contentKind: 'spaces' }, { type: CalloutFramingType.Spaces }],
  ['form', { contentKind: 'form' }, { type: CalloutFramingType.Form }],
  ['task board', { contentKind: 'task_board', responseKind: 'task' }, {}],
];

test.each(kinds.filter(([name]) => !['event', 'task board'].includes(name)))(
  'reads %s framing on a board through the same mapper as a standalone post',
  (_, intrinsic, framing) => {
    const board = post({
      contentKind: 'task_board',
      allowedResponseTypes: ['post'],
      content: {
        __typename: 'TaskBoardContent',
        framingKind: intrinsic.contentKind ?? 'text',
        framing: intrinsic.content?.__typename === 'TaskBoardContent' ? null : intrinsic.content,
        columns: [],
        tasks: [],
      },
    });
    const result = mapPostToCallout(board, []);
    expect(result.framing.type).toBe(framing.type ?? CalloutFramingType.None);
    expect(result.settings.contribution.allowedTypes).toEqual([CalloutContributionType.Post]);
  }
);

test('retains the authored order and repeated types for ordinary response settings', () => {
  const native = post({ allowedResponseTypes: ['link', 'memo', 'post', 'memo', 'collabora_document'] });
  expect(mapPostToCallout(native, []).settings.contribution.allowedTypes).toEqual([
    CalloutContributionType.Link,
    CalloutContributionType.Memo,
    CalloutContributionType.Post,
    CalloutContributionType.Memo,
    CalloutContributionType.CollaboraDocument,
  ]);
});

test('a form-framed board reads form controls separately from the ordinary policy and defaults', () => {
  const board = post({
    contentKind: 'task_board',
    allowedResponseTypes: ['post'],
    content: {
      __typename: 'TaskBoardContent',
      framingKind: 'form',
      framing: { __typename: 'FormContent', questions: [], responseCount: 2, myResponseCount: 1 },
      columns: [],
      tasks: [],
    },
    responsePolicy: { accept_new: true, read: 'admins', ordinary: { accept_new: false, who: 'members' } },
    responseDefaults: {
      title: 'Private survey',
      description: 'Answer privately',
      ordinary: { description: 'Describe the card' },
    },
  });
  const result = mapPostToCallout(board, []);
  expect(result.framing.form?.description).toBe('Answer privately');
  expect(result.framing.form?.settings.state).toBe(CalloutFormState.Open);
  expect(result.contributionDefaults.postDescription).toBe('Describe the card');
  expect(result.settings.contribution).toMatchObject({ enabled: false, allowedTypes: [CalloutContributionType.Post] });
});

describe('native post card mapper parity (021 FR-008)', () => {
  test.each(kinds)('%s: the native post fills the same PostCardData as the legacy callout', (_, native, framing) => {
    expect(mapCalloutDetailsToPostCard(mapPostToCallout(post(native), []), t)).toEqual(
      mapCalloutDetailsToPostCard(legacyCallout(framing), t)
    );
  });

  test('a draft renders where the server returns it, with the draft treatment', () => {
    const native = mapPostToCallout(post({ postStatus: 'DRAFT' }), []);
    expect(native.settings.visibility).toBe(CalloutVisibility.Draft);
    expect(mapCalloutDetailsToPostCard(native, t)).toEqual(mapCalloutDetailsToPostCard(legacyCallout({}, true), t));
  });

  test('a custom selection reads back with the items its content serves, a contributors post with its collection settings and a spaces post with its card variant', () => {
    const spaces = mapPostToCallout(
      post({
        contentKind: 'spaces',
        content: {
          __typename: 'SpacesContent',
          settings: { card_variant: 'expanded', selection: { mode: 'custom' } },
          hasHiddenSpaces: true,
          spaces: [{ id: 's2' }, { id: 's1' }],
        } as unknown as PostCardFragment['content'],
      }),
      []
    );
    expect(spaces.settings.framing).toEqual({
      commentsEnabled: true,
      selection: { mode: CalloutSelectionMode.Custom, selectedIds: ['s2', 's1'] },
      spaces: { cardVariant: SpaceCollectionCardVariant.Expanded },
    });
    expect(mapCalloutModelToEditFormValues(spaces)).toMatchObject({
      selectionMode: 'custom',
      selectedIds: ['s2', 's1'],
      cardVariant: 'expanded',
    });
    const contributors = mapPostToCallout(
      post({
        contentKind: 'contributors',
        content: {
          __typename: 'ContributorsContent',
          settings: { types: ['user'], selection: { mode: 'custom' } },
          contributors: [{ id: 'u1' }],
        } as unknown as PostCardFragment['content'],
      }),
      []
    );
    expect(contributors.settings.framing.selection).toEqual({ mode: CalloutSelectionMode.Custom, selectedIds: ['u1'] });
    const stored = mapPostToCallout(
      post({
        contentKind: 'contributors',
        content: {
          __typename: 'ContributorsContent',
          settings: {
            types: ['user', 'organization'],
            default_type: 'organization',
            view: 'map',
            map: { longitude: 4.9, latitude: 52.37, zoom: 6 },
          },
          contributorDetails: [],
        } as unknown as PostCardFragment['content'],
      }),
      []
    );
    expect(mapCalloutModelToEditFormValues(stored).contributorCollection).toEqual({
      types: ['user', 'organization'],
      defaultType: 'organization',
      defaultView: 'map',
      mapView: { longitude: 4.9, latitude: 52.37, zoom: 6 },
    });
    expect(mapCalloutModelToEditFormValues(spaces).contributorCollection).toEqual({
      types: ['user', 'organization', 'virtualContributor'],
      defaultType: 'user',
      defaultView: 'list',
      mapView: null,
    });
    const automatic = mapPostToCallout(
      post({
        contentKind: 'contributors',
        content: {
          __typename: 'ContributorsContent',
          settings: { types: ['user'] },
          contributorDetails: [{ actor: { id: 'u1' } }],
        } as unknown as PostCardFragment['content'],
      }),
      []
    );
    expect(mapCalloutModelToEditFormValues(automatic)).toMatchObject({ selectionMode: 'auto', selectedIds: [] });
  });

  // A poll has no responses, so `respond` says nothing about reacting on it (server-go#290).
  test.each([true, false])('takes the reaction verdict (%s) from can.react, not can.respond', react => {
    const can = { ...nativePost('p1').can, react, respond: !react };

    expect(mapPostToCallout(post({ contentKind: 'poll', content: poll, can }), []).canReact).toBe(react);
  });

  test('the poll model carries the served poll', () => {
    expect(mapPostToCallout(post({ contentKind: 'poll', content: poll }), []).framing.poll).toEqual({
      id: 'p1',
      title: 'Which?',
      status: PollStatus.Open,
      settings: {
        allowContributorsAddOptions: true,
        minResponses: 1,
        maxResponses: 2,
        resultsVisibility: PollResultsVisibility.TotalOnly,
        resultsDetail: PollResultsDetail.Percentage,
      },
      totalVotes: 3,
      canVote: false,
      canSeeDetailedResults: true,
      options: [
        { id: 'o1', text: 'A', sortOrder: 0, voteCount: 2, votePercentage: 67, voters: undefined },
        { id: 'o2', text: 'B', sortOrder: 1, voteCount: 1, votePercentage: 33, voters: undefined },
      ],
      myVote: { id: 'p1', selectedOptions: [{ id: 'o1' }] },
    });
  });

  test('the form model carries the served questions and policy', () => {
    const form = {
      __typename: 'FormContent' as const,
      questions: [
        { id: 'q1', prompt: 'Why?', type: 'single_choice', required: true, options: [{ id: 'a', label: 'A' }] },
      ],
      responseCount: 4,
      myResponseCount: 1,
    };
    const native = post({
      contentKind: 'form',
      content: form,
      responsePolicy: { max_per_contributor: 1, read: 'all' },
      responseDefaults: { title: 'Survey', description: 'Tell us', default_collapsed: true, questions: form.questions },
    });
    expect(mapPostToCallout(native, []).framing.form).toEqual({
      id: 'p1',
      title: 'Survey',
      description: 'Tell us',
      questions: [
        {
          id: 'q1',
          prompt: 'Why?',
          explanation: undefined,
          type: CalloutFormQuestionType.SingleChoice,
          required: true,
          options: [{ id: 'a', label: 'A' }],
        },
      ],
      settings: {
        visibility: CalloutFormResponseVisibility.Members,
        responseMode: CalloutFormResponseMode.Single,
        state: CalloutFormState.Open,
        defaultCollapsed: true,
      },
    });
  });

  test('a new response takes the served response defaults, as legacy contributionDefaults', () => {
    const native = post({ responseKind: 'text', responseDefaults: { display_name: 'Idea', description: 'Explain' } });
    expect(mapPostToCallout(native, []).contributionDefaults).toEqual({
      defaultDisplayName: 'Idea',
      postDescription: 'Explain',
    });
  });

  test.each([
    ['text', CalloutContributionType.Post, null],
    ['task', CalloutContributionType.Post, null],
    ['link', CalloutContributionType.Link, null],
    ['document', CalloutContributionType.Whiteboard, ['excalidraw']],
    ['document', CalloutContributionType.Memo, ['richtext']],
    ['document', CalloutContributionType.CollaboraDocument, ['office_text']],
  ])('response kind %s (%s) is the legacy contribution type', (responseKind, type, documentTypes) => {
    const native = post({ responseKind, responsePolicy: documentTypes && { allowed_document_types: documentTypes } });
    expect(mapPostToCallout(native, []).settings.contribution.allowedTypes).toEqual([type]);
  });
});

const legacyAuthor = { profile: { displayName: 'Ada', avatar: { uri: '/api/files/user-1' } } };

// One row per response kind (021 FR-009): a native response → the same card as the legacy contribution.
const responses: [string, ReturnType<typeof nativeResponse>, Parameters<typeof mapAnyContributionToCardData>[0]][] = [
  [
    'post',
    nativeResponse('r1'),
    {
      id: 'r1',
      post: {
        id: 'r1',
        createdDate: '2026-01-02T00:00:00.000Z',
        createdBy: legacyAuthor,
        profile: { displayName: 'Response r1', description: 'Body', url: '/response/r1', tagset: { tags: ['tag'] } },
        comments: { id: 'room-r1', messagesCount: 2 },
      },
    },
  ],
  [
    'whiteboard',
    nativeResponse('r2', {
      contentKind: 'document',
      content: document(DocType.Excalidraw, { preview: { url: '/w.png' } }),
    }),
    {
      id: 'r2',
      whiteboard: {
        id: 'd1',
        createdDate: '2026-01-02T00:00:00.000Z',
        createdBy: legacyAuthor,
        profile: { displayName: 'Response r2', url: '/response/r2', visual: { uri: '/w.png' } },
      },
    },
  ],
  [
    'memo',
    nativeResponse('r3', {
      contentKind: 'document',
      content: document(DocType.Richtext, {
        preview: { __typename: 'File', url: '/api/files/memo-r3' },
        attestations: [
          { __typename: 'Attestation', id: 'a1', status: 'failed' },
          { __typename: 'Attestation', id: 'a2', status: 'valid' },
        ],
      }),
    }),
    {
      id: 'r3',
      memo: {
        id: 'd1',
        createdDate: '2026-01-02T00:00:00.000Z',
        createdBy: legacyAuthor,
        profile: { displayName: 'Response r3', url: '/response/r3' },
        previewUrl: '/api/files/memo-r3',
        signedCopiesCount: 1,
      },
    },
  ],
  [
    'document',
    nativeResponse('r4', {
      contentKind: 'document',
      content: document(DocType.OfficeText, { preview: { url: '/api/files/office-text-preview' } }),
    }),
    {
      id: 'r4',
      collaboraDocument: {
        id: 'd1',
        documentType: CollaboraDocumentType.Wordprocessing,
        previewUrl: '/api/files/office-text-preview',
        createdDate: '2026-01-02T00:00:00.000Z',
        createdBy: legacyAuthor,
        profile: { displayName: 'Response r4', url: '/response/r4' },
      },
    },
  ],
  [
    'link',
    nativeResponse('r5', {
      contentKind: 'link',
      can: { update: true, delete: false, moveTask: false, comment: false },
      content: {
        __typename: 'LinkContent',
        link: { id: 'k5', uri: 'https://example.org/x', title: 'X', description: 'About x', file: null },
      },
    }),
    {
      id: 'r5',
      link: {
        id: 'k5',
        uri: 'https://example.org/x',
        profile: { displayName: 'X', description: 'About x' },
        authorization: { myPrivileges: ['UPDATE'] },
      },
    },
  ],
];

describe('native response card mapper parity (021 FR-009)', () => {
  test.each(responses)('%s response renders the same card as the legacy contribution', (_, native, legacy) => {
    expect(mapResponseToCardData(native)).toEqual(mapAnyContributionToCardData(legacy));
  });
});

describe('native post index mapper (021 D9)', () => {
  test('a whiteboard post collecting memos shows the whiteboard kind and memo count', () => {
    const row = nativePost('p2', {
      sortOrder: 1,
      contentKind: 'document',
      responseKind: 'document',
      responsePolicy: { allowed_document_types: ['richtext'] },
      responseCount: 2,
      content: document(DocType.Excalidraw),
      about: { __typename: 'About', displayName: 'Board p2', description: null },
    });
    expect(mapPostIndexRowsToListItems([row], 2, t)).toEqual([
      {
        id: 'p2',
        title: 'Board p2',
        type: 'whiteboard',
        href: '/space/collaboration/p2?tab=2',
        meta: 'knowledge.count.memo:2',
      },
    ]);
  });

  test('a post row shows the text kind and post count', () => {
    const row = nativePost('p1', { responseKind: 'text', responseCount: 3 });
    expect(mapPostIndexRowsToListItems([row], 2, t)).toEqual([
      {
        id: 'p1',
        title: 'Post p1',
        type: 'text',
        href: '/space/collaboration/p1?tab=2',
        meta: 'knowledge.count.post:3',
      },
    ]);
  });
});

describe('native save-as prefill', () => {
  test.each([
    [DocType.Richtext, { memoId: 'd1', whiteboardId: undefined }],
    [DocType.Excalidraw, { memoId: undefined, whiteboardId: 'd1' }],
  ])('carries the live %s framing id so an opened framing draft copies its content', (docType, editMeta) => {
    const callout = mapPostToCallout(post({ contentKind: 'document', content: document(docType) }), []);
    expect(mapCalloutModelToFormValues(callout).editMeta).toMatchObject(editMeta);
  });
});
