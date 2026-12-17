import { describe, expect, it } from 'vitest';
import { CollaboraDocumentType } from '@/core/apollo/generated/graphql-schema';
import { DocType, type PostCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { EmptyWhiteboardString } from '@/domain/common/whiteboard/EmptyWhiteboard';
import { nativePost } from '@/main/crdPages/space/dataMappers/nativePostFixtures.test-utils';
import { calloutTemplateContentToFormValues } from '../calloutTemplateMapper';

// ---------------------------------------------------------------------------
// calloutTemplateContentToFormValues
// ---------------------------------------------------------------------------

type Content = NonNullable<PostCardFragment['content']>;
const content = (value: object) => value as Content;
const noDocuments = { documents: [] };

/** A template's body post: a text post with one reference link and post responses open to members. */
const body = (overrides: Partial<PostCardFragment> = {}) =>
  nativePost('body-1', {
    about: { __typename: 'About', displayName: 'Framed thing', description: 'desc' },
    tags: ['alpha', 'beta'],
    commentsEnabled: false,
    links: [
      {
        __typename: 'Link',
        id: 'ref-1',
        title: 'Docs',
        description: 'd',
        uri: 'https://x.test',
        file: null,
        sortOrder: 0,
      },
    ],
    responseKind: 'text',
    responsePolicy: { who: 'members', accept_new: true, comments_on_responses: true },
    responseDefaults: { display_name: 'Item', description: 'A post' },
    ...overrides,
  });

const documentContent = (id: string, docType: DocType, preview?: string) =>
  content({
    __typename: 'DocumentContent',
    document: {
      __typename: 'Document',
      id,
      docType,
      url: `/document/${id}`,
      preview: preview ? { __typename: 'Preview', url: preview } : null,
      about: { __typename: 'About', displayName: 'Doc' },
      can: { __typename: 'DocumentCan', read: true, edit: true, share: false },
      attestations: [],
    },
  });

describe('calloutTemplateContentToFormValues', () => {
  it('round-trips the about, tags, references and response settings of the body post', () => {
    expect(calloutTemplateContentToFormValues(body(), noDocuments)).toMatchObject({
      title: 'Framed thing',
      description: 'desc',
      tags: ['alpha', 'beta'],
      framingChip: 'none',
      framingCommentsEnabled: false,
      responseTypes: ['post'],
      allowedActors: { members: true, admins: true },
      contributionCommentsEnabled: true,
      contributionDefaults: {
        defaultDisplayName: 'Item',
        postDescription: 'A post',
        whiteboardContentAvailable: false,
        sourceCalloutId: 'body-1',
      },
      referenceRows: [{ id: 'ref-1', name: 'Docs', uri: 'https://x.test', description: 'd' }],
      notifyMembers: false,
      editMeta: { framingProfileId: 'body-1', originalReferenceIds: ['ref-1'] },
    });
  });

  it('restores board mode and its columns in order from a board template, and leaves it off otherwise', () => {
    const board = body({
      contentKind: 'task_board',
      content: content({
        __typename: 'TaskBoardContent',
        framingKind: 'text',
        framing: null,
        columns: [
          { id: 'c3', name: 'Done', sortOrder: 2 },
          { id: 'c1', name: 'To do', sortOrder: 0 },
          { id: 'c2', name: 'Doing', sortOrder: 1 },
        ],
        tasks: [],
      }),
    });
    expect(calloutTemplateContentToFormValues(board, noDocuments)).toMatchObject({
      taskBoard: true,
      taskBoardColumns: ['To do', 'Doing', 'Done'],
    });
    expect(calloutTemplateContentToFormValues(body(), noDocuments)).toMatchObject({
      taskBoard: false,
      taskBoardColumns: [],
    });
  });

  it('reads back the contributor-collection config (feature 008) and the subspaces card variant', () => {
    const contributors = body({
      contentKind: 'contributors',
      content: content({
        __typename: 'ContributorsContent',
        settings: {
          types: ['organization', 'user'],
          default_type: 'organization',
          view: 'map',
          map: { longitude: 4.9, latitude: 52.37, zoom: 10 },
        },
        counts: [],
        contributors: [],
      }),
    });
    expect(calloutTemplateContentToFormValues(contributors, noDocuments).contributorCollection).toEqual({
      types: ['organization', 'user'],
      defaultType: 'organization',
      defaultView: 'map',
      mapView: { longitude: 4.9, latitude: 52.37, zoom: 10 },
    });
    const spaces = (settings: object) =>
      body({
        contentKind: 'spaces',
        content: content({ __typename: 'SpacesContent', settings, hasHiddenSpaces: false, spaces: [] }),
      });
    expect(calloutTemplateContentToFormValues(spaces({ card_variant: 'expanded' }), noDocuments).cardVariant).toBe(
      'expanded'
    );
    expect(calloutTemplateContentToFormValues(spaces({}), noDocuments).cardVariant).toBe('compact');
  });

  it('seeds an empty whiteboard placeholder with the server-rendered preview (#29, D16)', () => {
    const whiteboard = body({
      contentKind: 'document',
      content: documentContent('wb-1', DocType.Excalidraw, 'https://files.test/wb.png'),
    });
    expect(calloutTemplateContentToFormValues(whiteboard, noDocuments)).toMatchObject({
      framingChip: 'whiteboard',
      whiteboardContent: EmptyWhiteboardString,
      whiteboardPreviewServerUrl: 'https://files.test/wb.png',
      whiteboardConfigured: true,
      editMeta: { whiteboardId: 'wb-1' },
    });
  });

  it("copies the memo body from the framing memo's Markdown", () => {
    const memo = body({ contentKind: 'document', content: documentContent('memo-1', DocType.Richtext) });
    expect(calloutTemplateContentToFormValues(memo, { documents: [], memoMarkdown: '# Hello' })).toMatchObject({
      framingChip: 'memo',
      memoMarkdown: '# Hello',
      editMeta: { memoId: 'memo-1' },
    });
  });

  it('carries the office document type and the document the new callout copies (spec 085 §6 D15)', () => {
    const office = body({ contentKind: 'document', content: documentContent('doc-1', DocType.OfficeSlides) });
    expect(calloutTemplateContentToFormValues(office, noDocuments)).toMatchObject({
      framingChip: 'document',
      collaboraDocumentType: CollaboraDocumentType.Presentation,
      editMeta: { collaboraDocumentId: 'doc-1' },
    });
    expect(calloutTemplateContentToFormValues(body(), noDocuments).editMeta?.collaboraDocumentId).toBeUndefined();
  });

  it('reconstructs the poll question, options in order and settings', () => {
    const option = (id: string, value: string, sortOrder: number) => ({
      __typename: 'PollOption',
      id,
      value,
      sortOrder,
      votes: null,
      percentage: null,
      mine: false,
      voters: null,
    });
    const poll = body({
      contentKind: 'poll',
      content: content({
        __typename: 'PollContent',
        question: 'Which?',
        status: 'OPEN',
        deadline: null,
        settings: { max: 1, allow_add: true, results_visibility: 'hidden', results_detail: 'count' },
        totalVotes: null,
        myVotes: [],
        options: [option('o2', 'B', 1), option('o1', 'A', 0)],
      }),
    });
    expect(calloutTemplateContentToFormValues(poll, noDocuments)).toMatchObject({
      framingChip: 'poll',
      pollQuestion: 'Which?',
      pollOptions: [
        { id: 'o1', text: 'A' },
        { id: 'o2', text: 'B' },
      ],
      pollAllowMultiple: false,
      pollAllowCustomOptions: true,
      pollHideResultsUntilVoted: true,
      pollShowVoterAvatars: false,
      editMeta: { pollId: 'body-1' },
    });
  });

  it('reconstructs the Form definition, settings and form id', () => {
    const form = body({
      contentKind: 'form',
      content: content({
        __typename: 'FormContent',
        questions: [{ id: 'q1', prompt: 'Why?', type: 'long_text', required: true }],
        responseCount: 0,
        myResponseCount: 0,
      }),
      responsePolicy: { read: 'all', max_per_contributor: 1, accept_new: false },
      responseDefaults: { title: 'Intake', description: 'Tell us', default_collapsed: true },
    });
    const values = calloutTemplateContentToFormValues(form, noDocuments);
    expect(values).toMatchObject({
      framingChip: 'form',
      formTitle: 'Intake',
      formDescription: 'Tell us',
      formSettings: { visibility: 'MEMBERS', responseMode: 'SINGLE', state: 'CLOSED', defaultCollapsed: true },
      editMeta: { formId: 'body-1' },
    });
    expect(values.formQuestions?.map(question => question.prompt)).toEqual(['Why?']);
  });

  it('captures the media gallery identity and original ordering for edit persistence', () => {
    const gallery = body({
      contentKind: 'gallery',
      content: content({
        __typename: 'GalleryContent',
        images: [{ alt: 'First', file: { __typename: 'File', id: 'f1', url: '/api/files/f1', mime: 'image/png' } }],
      }),
    });
    expect(calloutTemplateContentToFormValues(gallery, noDocuments)).toMatchObject({
      framingChip: 'image',
      mediaGalleryVisuals: [{ id: 'f1', uri: '/api/files/f1', altText: 'First' }],
      editMeta: {
        mediaGalleryId: 'body-1',
        originalMediaGalleryVisualIds: ['f1'],
        originalMediaGallerySortOrders: { f1: 0 },
      },
    });
  });

  it('reads the response type from the response kind, office documents included', () => {
    const responds = (responseKind: string | null, allowed?: string[]) =>
      calloutTemplateContentToFormValues(
        body({ responseKind, responsePolicy: allowed ? { allowed_document_types: allowed } : {} }),
        noDocuments
      ).responseTypes?.[0];
    expect(responds('document', ['office_text', 'pdf'])).toBe('document');
    expect(responds('document', ['richtext'])).toBe('memo');
    expect(responds('document', ['excalidraw'])).toBe('whiteboard');
    expect(responds('link')).toBe('link');
    expect(responds(null)).toBeUndefined();
  });

  it('keeps the response type when no one may respond (D14)', () => {
    const closed = body({ responsePolicy: { accept_new: false } });
    expect(calloutTemplateContentToFormValues(closed, noDocuments)).toMatchObject({
      responseTypes: ['post'],
      allowedActors: { members: false, admins: false },
    });
  });

  it('marks the response whiteboard available when the body has a RESPONSE_DEFAULT whiteboard document', () => {
    const documents = [
      { __typename: 'Document', id: 'd1', entityType: 'document', role: 'RESPONSE_DEFAULT', docType: 'EXCALIDRAW' },
    ];
    const values = calloutTemplateContentToFormValues(body(), { documents } as never);
    expect(values.contributionDefaults?.whiteboardContentAvailable).toBe(true);
  });
});
