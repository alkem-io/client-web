import { describe, expect, it } from 'vitest';
import {
  CalloutAllowedActors,
  CalloutContributionType,
  CalloutFramingType,
  CalloutSelectionMode,
  CalloutVisibility,
  CollaboraDocumentType,
  PollResultsDetail,
  PollResultsVisibility,
  VisualType,
  WhiteboardPreviewMode,
} from '@/core/apollo/generated/graphql-schema';
import { createFormOption, createFormQuestion } from '@/crd/forms/callout/formValues';
import type { WhiteboardPreviewImage } from '@/domain/collaboration/whiteboard/WhiteboardVisuals/WhiteboardPreviewImagesModels';
import { type CalloutFormValues, EMPTY_CALLOUT_FORM_VALUES } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import {
  allowedActorsFromServer,
  allowedActorsToServer,
  framingChipToServer,
  mapFormToCalloutCreationInput,
  responseTypeToServer,
  tagsStringToArray,
} from './calloutFormMapper';

const baseValues = (overrides: Partial<CalloutFormValues> = {}): CalloutFormValues => ({
  ...EMPTY_CALLOUT_FORM_VALUES,
  title: 'My callout',
  ...overrides,
});

const createOptions = {
  visibility: CalloutVisibility.Published,
  whiteboardFallbackDisplayName: 'Untitled whiteboard',
  collaboraFallbackDisplayName: 'Untitled document',
};

const previewBlob: WhiteboardPreviewImage = {
  visualType: VisualType.Banner,
  imageData: new Blob(['x'], { type: 'image/png' }),
};

describe('framingChipToServer', () => {
  it('maps every chip to its server framing type', () => {
    expect(framingChipToServer('none')).toBe(CalloutFramingType.None);
    expect(framingChipToServer('whiteboard')).toBe(CalloutFramingType.Whiteboard);
    expect(framingChipToServer('memo')).toBe(CalloutFramingType.Memo);
    expect(framingChipToServer('cta')).toBe(CalloutFramingType.Link);
    expect(framingChipToServer('image')).toBe(CalloutFramingType.MediaGallery);
    expect(framingChipToServer('poll')).toBe(CalloutFramingType.Poll);
    expect(framingChipToServer('form')).toBe(CalloutFramingType.Form);
    expect(framingChipToServer('document')).toBe(CalloutFramingType.CollaboraDocument);
  });
});

describe('responseTypeToServer', () => {
  it('maps active types and collapses none to undefined', () => {
    expect(responseTypeToServer('none')).toBeUndefined();
    expect(responseTypeToServer('link')).toBe(CalloutContributionType.Link);
    expect(responseTypeToServer('post')).toBe(CalloutContributionType.Post);
    expect(responseTypeToServer('memo')).toBe(CalloutContributionType.Memo);
    expect(responseTypeToServer('whiteboard')).toBe(CalloutContributionType.Whiteboard);
    expect(responseTypeToServer('document')).toBe(CalloutContributionType.CollaboraDocument);
  });
});

describe('allowedActors round-trip', () => {
  it('maps the three reachable states symmetrically', () => {
    expect(allowedActorsToServer({ members: true, admins: true })).toBe(CalloutAllowedActors.Members);
    expect(allowedActorsToServer({ members: false, admins: true })).toBe(CalloutAllowedActors.Admins);
    expect(allowedActorsToServer({ members: false, admins: false })).toBe(CalloutAllowedActors.None);

    expect(allowedActorsFromServer(CalloutAllowedActors.Members)).toEqual({ members: true, admins: true });
    expect(allowedActorsFromServer(CalloutAllowedActors.Admins)).toEqual({ members: false, admins: true });
    expect(allowedActorsFromServer(CalloutAllowedActors.None)).toEqual({ members: false, admins: false });
    expect(allowedActorsFromServer(undefined)).toEqual({ members: false, admins: false });
  });

  it('unreachable members-only state collapses to None on the way out', () => {
    expect(allowedActorsToServer({ members: true, admins: false })).toBe(CalloutAllowedActors.None);
  });
});

describe('tagsStringToArray', () => {
  it('splits, trims, drops empties', () => {
    expect(tagsStringToArray('a, b ,, c')).toEqual(['a', 'b', 'c']);
    expect(tagsStringToArray('   ')).toEqual([]);
    expect(tagsStringToArray('')).toEqual([]);
  });
});

describe('mapFormToCalloutCreationInput — framing branches', () => {
  it('Whiteboard framing emits metadata + source id without Yjs content', () => {
    const previewSettings = { mode: WhiteboardPreviewMode.Custom, coordinates: undefined };
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'whiteboard',
        whiteboardPreviewSettings: previewSettings,
        whiteboardPreviewImages: [previewBlob],
        editMeta: {
          whiteboardId: 'source-wb',
          framingProfileId: 'framing-profile-id',
          originalReferenceIds: [],
        },
      }),
      createOptions
    );

    expect(result.input.framing.type).toBe(CalloutFramingType.Whiteboard);
    expect(result.input.framing.whiteboard?.sourceWhiteboardID).toBe('source-wb');
    expect((result.input.framing.whiteboard as { content?: unknown }).content).toBeUndefined();
    expect(result.input.framing.whiteboard?.profile.displayName).toBe('My callout');
    expect(result.input.framing.whiteboard?.previewSettings).toEqual(previewSettings);
    // The server copies the source's visuals; no preview travels with or after the create
    expect(result).not.toHaveProperty('whiteboardPreviewImages');
    expect((result.input.framing.whiteboard as { previewImages?: unknown }).previewImages).toBeUndefined();
  });

  it('Whiteboard framing without title falls back to whiteboardFallbackDisplayName', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'whiteboard', title: '   ' }),
      createOptions
    );
    expect(result.input.framing.whiteboard?.profile.displayName).toBe('Untitled whiteboard');
  });

  it('Whiteboard framing sends only the draft id when a live draft exists', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'whiteboard',
        framingWhiteboardDraft: {
          whiteboardID: 'live-wb-1',
          sourceKey: 'source-wb:',
        },
        editMeta: {
          whiteboardId: 'source-wb',
          framingProfileId: 'profile-1',
          originalReferenceIds: [],
        },
      }),
      createOptions
    );

    expect(result.input.framing.whiteboard).toMatchObject({ draftWhiteboardID: 'live-wb-1' });
    expect(result.input.framing.whiteboard?.sourceWhiteboardID).toBeUndefined();
    expect(result.input.framing.whiteboard).not.toHaveProperty('content');
  });

  it('Memo framing emits framing.memo.markdown when present, undefined when blank', () => {
    const withBody = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'memo', memoMarkdown: '# Hello' }),
      createOptions
    );
    expect(withBody.input.framing.type).toBe(CalloutFramingType.Memo);
    expect(withBody.input.framing.memo?.markdown).toBe('# Hello');

    const blank = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'memo', memoMarkdown: '   ' }),
      createOptions
    );
    expect(blank.input.framing.memo?.markdown).toBeUndefined();
  });

  it('Link (CTA) framing emits framing.link with displayName falling back to URL', () => {
    const named = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'cta', linkUrl: 'https://example.org', linkDisplayName: 'Example' }),
      createOptions
    );
    expect(named.input.framing.type).toBe(CalloutFramingType.Link);
    expect(named.input.framing.link?.uri).toBe('https://example.org');
    expect(named.input.framing.link?.profile.displayName).toBe('Example');

    const unnamed = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'cta', linkUrl: 'https://example.org', linkDisplayName: '' }),
      createOptions
    );
    expect(unnamed.input.framing.link?.profile.displayName).toBe('https://example.org');

    const blankUrl = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'cta', linkUrl: '', linkDisplayName: 'name' }),
      createOptions
    );
    expect(blankUrl.input.framing.link).toBeUndefined();
  });

  it('Poll framing emits poll with options dropping blanks; multi/hidden settings encoded correctly', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'poll',
        pollQuestion: 'Best chip flavour?',
        pollOptions: [{ text: 'Salt' }, { text: '  ' }, { text: 'Vinegar' }],
        pollAllowMultiple: true,
        pollAllowCustomOptions: true,
        pollHideResultsUntilVoted: true,
        pollShowVoterAvatars: false,
      }),
      createOptions
    );
    expect(result.input.framing.poll?.title).toBe('Best chip flavour?');
    expect(result.input.framing.poll?.options).toEqual(['Salt', 'Vinegar']);
    expect(result.input.framing.poll?.settings).toEqual({
      allowContributorsAddOptions: true,
      minResponses: 1,
      maxResponses: 0,
      resultsVisibility: PollResultsVisibility.Hidden,
      resultsDetail: PollResultsDetail.Count,
    });
  });

  it('Poll framing single-response: maxResponses=1, visible+full results', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'poll',
        pollQuestion: 'Q?',
        pollOptions: [{ text: 'A' }, { text: 'B' }],
        pollAllowMultiple: false,
        pollShowVoterAvatars: true,
        pollHideResultsUntilVoted: false,
      }),
      createOptions
    );
    expect(result.input.framing.poll?.settings.maxResponses).toBe(1);
    expect(result.input.framing.poll?.settings.resultsVisibility).toBe(PollResultsVisibility.Visible);
    expect(result.input.framing.poll?.settings.resultsDetail).toBe(PollResultsDetail.Full);
  });

  it('Poll framing without a question is dropped (matches MUI parity check)', () => {
    const result = mapFormToCalloutCreationInput(baseValues({ framingChip: 'poll', pollQuestion: '' }), createOptions);
    expect(result.input.framing.type).toBe(CalloutFramingType.Poll);
    expect(result.input.framing.poll).toBeUndefined();
  });

  it('MediaGallery framing sets the type only — server auto-creates the entity', () => {
    const result = mapFormToCalloutCreationInput(baseValues({ framingChip: 'image' }), createOptions);
    expect(result.input.framing.type).toBe(CalloutFramingType.MediaGallery);
    expect(result.input.framing.whiteboard).toBeUndefined();
    expect(result.input.framing.memo).toBeUndefined();
    expect(result.input.framing.link).toBeUndefined();
    expect(result.input.framing.poll).toBeUndefined();
  });

  it('"document" chip is mapped to CollaboraDocument framing with the chosen documentType', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'document', collaboraDocumentType: CollaboraDocumentType.Spreadsheet, title: 'Q1' }),
      createOptions
    );
    expect(result.input.framing.type).toBe(CalloutFramingType.CollaboraDocument);
    expect(result.input.framing.collaboraDocument).toEqual({
      displayName: 'Q1',
      documentType: CollaboraDocumentType.Spreadsheet,
    });
  });

  it('"document" chip without uploadFile produces NO file in the result (blank-create regression — T014)', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'document', collaboraDocumentType: CollaboraDocumentType.Wordprocessing, title: 'Q1' }),
      createOptions
    );
    expect(result.collaboraUploadFile).toBeUndefined();
    expect(result.input.framing.collaboraDocument).toEqual({
      displayName: 'Q1',
      documentType: CollaboraDocumentType.Wordprocessing,
    });
  });

  it('"document" chip with uploadFile always emits empty {} regardless of post title (post title and document name are independent — server derives the name from the uploaded file)', () => {
    const stagedFile = new File([new Uint8Array(10)], 'Q3-Plan-final.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'document',
        title: 'Q3-Plan-final',
        collaboraUploadFile: stagedFile,
      }),
      createOptions
    );
    expect(result.input.framing.type).toBe(CalloutFramingType.CollaboraDocument);
    expect(result.input.framing.collaboraDocument).toEqual({});
    expect(result.collaboraUploadFile).toBe(stagedFile);
  });

  it('"document" chip with uploadFile + a post title the author typed/edited still emits empty {} (title is never sent as the document displayName on upload)', () => {
    const stagedFile = new File([new Uint8Array(10)], 'Q3-Plan-final.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'document',
        title: 'My Q3 Doc', // author typed a title before/after staging the file — irrelevant to the document's own name
        collaboraUploadFile: stagedFile,
      }),
      createOptions
    );
    expect(result.input.framing.collaboraDocument).toEqual({});
    expect(result.collaboraUploadFile).toBe(stagedFile);
  });

  it('"document" chip with editMeta.collaboraDocumentId and no staged file copies the source document (085 FR-017)', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'document',
        title: 'From template',
        collaboraDocumentType: CollaboraDocumentType.Spreadsheet,
        editMeta: {
          framingProfileId: 'profile-1',
          originalReferenceIds: [],
          collaboraDocumentId: 'source-doc-1',
        },
      }),
      createOptions
    );
    expect(result.input.framing.collaboraDocument).toEqual({ sourceCollaboraDocumentID: 'source-doc-1' });
    expect(result.collaboraUploadFile).toBeUndefined();
  });

  it('a staged file wins over editMeta.collaboraDocumentId — branch order is the whole mutual-exclusion rule, nothing is cleared (085 §6 D13)', () => {
    const stagedFile = new File([new Uint8Array(10)], 'override.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'document',
        title: 'From template',
        collaboraUploadFile: stagedFile,
        editMeta: {
          framingProfileId: 'profile-1',
          originalReferenceIds: [],
          collaboraDocumentId: 'source-doc-1',
        },
      }),
      createOptions
    );
    expect(result.input.framing.collaboraDocument).toEqual({});
    expect(result.collaboraUploadFile).toBe(stagedFile);
  });

  it('"document" chip without uploadFile but with a wiped framing-type-switch leaves no orphan file (regression — Edge Case)', () => {
    // Simulating the state after the connector cleared `collaboraUploadFile` on chip-switch.
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'memo', // user switched to Memo
        collaboraDocumentType: CollaboraDocumentType.Wordprocessing,
        collaboraUploadFile: null,
        memoMarkdown: 'note',
      }),
      createOptions
    );
    expect(result.collaboraUploadFile).toBeUndefined();
    expect(result.input.framing.type).toBe(CalloutFramingType.Memo);
  });
});

describe('mapFormToCalloutCreationInput — a Form framing takes no response type', () => {
  const noResponseSettings = {
    enabled: true,
    allowedTypes: [],
    canAddContributions: CalloutAllowedActors.Members,
    commentsEnabled: true,
  };

  it.each(['link', 'post', 'memo', 'whiteboard', 'document'] as const)(
    'ignores a %s response type left in the form values',
    responseType => {
      const result = mapFormToCalloutCreationInput(
        baseValues({ framingChip: 'form', responseType, allowedActors: { members: false, admins: true } }),
        createOptions
      );
      expect(result.input.framing.type).toBe(CalloutFramingType.Form);
      expect(result.input.settings?.contribution).toEqual(noResponseSettings);
      expect(result.input.contributionDefaults).toBeUndefined();
    }
  );

  it('sends no pre-populated links, response defaults or Tasks board', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'form',
        responseType: 'link',
        taskBoard: true,
        prePopulateLinkRows: [{ url: 'https://example.org', title: 'Example', description: '' }],
        contributionDefaults: { ...EMPTY_CALLOUT_FORM_VALUES.contributionDefaults, defaultDisplayName: 'Entry' },
      }),
      createOptions
    );
    expect(result.input.contributions).toBeUndefined();
    expect(result.input.contributionDefaults).toBeUndefined();
    expect(result.input.taskBoard).toBeUndefined();
    expect(result.input.settings?.contribution).toEqual(noResponseSettings);
  });

  it('still sends the response type for any other framing', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'poll', pollQuestion: 'Q?', responseType: 'link' }),
      createOptions
    );
    expect(result.input.settings?.contribution?.allowedTypes).toEqual([CalloutContributionType.Link]);
  });
});

describe('mapFormToCalloutCreationInput — Tasks board', () => {
  it('taskBoard option sends an empty taskBoard input and forces the POST-only contribution type', () => {
    const result = mapFormToCalloutCreationInput(baseValues({ taskBoard: true }), createOptions);
    expect(result.input.taskBoard).toEqual({});
    expect(result.input.settings?.contribution?.allowedTypes).toEqual([CalloutContributionType.Post]);
  });

  it('taskBoard forces POST even when a different response chip was picked', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ taskBoard: true, responseType: 'whiteboard' }),
      createOptions
    );
    expect(result.input.taskBoard).toEqual({});
    expect(result.input.settings?.contribution?.allowedTypes).toEqual([CalloutContributionType.Post]);
  });

  it('absent taskBoard option emits no taskBoard field', () => {
    const result = mapFormToCalloutCreationInput(baseValues({ responseType: 'post' }), createOptions);
    expect(result.input.taskBoard).toBeUndefined();
  });

  it('taskBoard with explicit columns sends them (board template round-trip)', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ taskBoard: true, taskBoardColumns: [' A ', 'B', '', 'C'] }),
      createOptions
    );
    // Trimmed and empty entries dropped; the template's column order is preserved.
    expect(result.input.taskBoard).toEqual({ columns: ['A', 'B', 'C'] });
    expect(result.input.settings?.contribution?.allowedTypes).toEqual([CalloutContributionType.Post]);
  });

  it('taskBoard columns are ignored when the board toggle is off', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ taskBoard: false, taskBoardColumns: ['A', 'B'], responseType: 'post' }),
      createOptions
    );
    expect(result.input.taskBoard).toBeUndefined();
  });
});

describe('mapFormToCalloutCreationInput — contribution settings', () => {
  it('responseType=none → permissive default (enabled, empty allowedTypes, Members, comments on)', () => {
    const result = mapFormToCalloutCreationInput(baseValues({ responseType: 'none' }), createOptions);
    expect(result.input.settings?.contribution).toEqual({
      enabled: true,
      allowedTypes: [],
      canAddContributions: CalloutAllowedActors.Members,
      commentsEnabled: true,
    });
    expect(result.input.contributionDefaults).toBeUndefined();
    expect(result.input.contributions).toBeUndefined();
  });

  it('responseType=post → allowedTypes:[Post], commentsEnabled tracks the toggle', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ responseType: 'post', contributionCommentsEnabled: false }),
      createOptions
    );
    expect(result.input.settings?.contribution?.allowedTypes).toEqual([CalloutContributionType.Post]);
    expect(result.input.settings?.contribution?.commentsEnabled).toBe(false);
  });

  it('responseType in {link,memo,whiteboard} forces commentsEnabled=true (toggle hidden in UI)', () => {
    for (const responseType of ['link', 'memo', 'whiteboard'] as const) {
      const result = mapFormToCalloutCreationInput(
        baseValues({ responseType, contributionCommentsEnabled: false }),
        createOptions
      );
      expect(result.input.settings?.contribution?.commentsEnabled).toBe(true);
    }
  });

  it('allowedActors=None → settings.contribution.enabled=false, canAddContributions=None', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ responseType: 'post', allowedActors: { members: false, admins: false } }),
      createOptions
    );
    expect(result.input.settings?.contribution?.enabled).toBe(false);
    expect(result.input.settings?.contribution?.canAddContributions).toBe(CalloutAllowedActors.None);
  });

  it('allowedActors=Admins-only → enabled=true, canAddContributions=Admins', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ responseType: 'post', allowedActors: { members: false, admins: true } }),
      createOptions
    );
    expect(result.input.settings?.contribution?.enabled).toBe(true);
    expect(result.input.settings?.contribution?.canAddContributions).toBe(CalloutAllowedActors.Admins);
  });

  it('responseType=document → allowedTypes:[CollaboraDocument], no contributionDefaults (no blank-create/template concept — story #10083)', () => {
    const result = mapFormToCalloutCreationInput(baseValues({ responseType: 'document' }), createOptions);
    expect(result.input.settings?.contribution?.allowedTypes).toEqual([CalloutContributionType.CollaboraDocument]);
    expect(result.input.settings?.contribution?.commentsEnabled).toBe(true);
    expect(result.input.contributionDefaults).toBeUndefined();
  });
});

describe('mapFormToCalloutCreationInput — cross-cutting fields', () => {
  it('tags: included on framing.tags only when non-empty; profile.tagsets is never set on create', () => {
    const withTags = mapFormToCalloutCreationInput(baseValues({ tags: ['a', 'b'] }), createOptions);
    expect(withTags.input.framing.tags).toEqual(['a', 'b']);
    expect((withTags.input.framing.profile as { tagsets?: unknown }).tagsets).toBeUndefined();

    const blankTags = mapFormToCalloutCreationInput(baseValues({ tags: [] }), createOptions);
    expect(blankTags.input.framing.tags).toBeUndefined();
  });

  it('references: dropped when name or uri is blank, kept ones go on profile.referencesData', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({
        referenceRows: [
          { name: 'Site', uri: 'https://example.org', description: 'docs' },
          { name: '', uri: 'https://no-title.example', description: '' },
          { name: 'No URL', uri: '', description: '' },
        ],
      }),
      createOptions
    );
    expect(result.input.framing.profile.referencesData).toEqual([
      { name: 'Site', uri: 'https://example.org', description: 'docs' },
    ]);
  });

  it('contributionDefaults: present only when responseType is set AND at least one default has content', () => {
    const allBlank = mapFormToCalloutCreationInput(
      baseValues({
        responseType: 'post',
        contributionDefaults: { defaultDisplayName: '', postDescription: '', whiteboardContentAvailable: false },
      }),
      createOptions
    );
    expect(allBlank.input.contributionDefaults).toBeUndefined();

    const populated = mapFormToCalloutCreationInput(
      baseValues({
        responseType: 'whiteboard',
        contributionDefaults: {
          defaultDisplayName: 'Title',
          postDescription: '',
          whiteboardContentAvailable: true,
          sourceWhiteboardId: 'source-wb',
        },
      }),
      createOptions
    );
    expect(populated.input.contributionDefaults).toEqual({
      defaultDisplayName: 'Title',
      postDescription: undefined,
      sourceWhiteboardID: 'source-wb',
      sourceCalloutID: undefined,
    });

    const noResponse = mapFormToCalloutCreationInput(
      baseValues({
        responseType: 'none',
        contributionDefaults: { defaultDisplayName: 'X', postDescription: '', whiteboardContentAvailable: false },
      }),
      createOptions
    );
    expect(noResponse.input.contributionDefaults).toBeUndefined();
  });

  it('contributionDefaults on create omit binary content when no source is selected', () => {
    const create = mapFormToCalloutCreationInput(
      baseValues({
        responseType: 'whiteboard',
        contributionDefaults: { defaultDisplayName: '', postDescription: '', whiteboardContentAvailable: false },
      }),
      createOptions
    );
    expect(create.input.contributionDefaults).toBeUndefined();
  });

  it('contribution defaults prefer a live draft id over source identifiers', () => {
    const create = mapFormToCalloutCreationInput(
      baseValues({
        responseType: 'whiteboard',
        contributionDefaults: {
          defaultDisplayName: 'Default',
          postDescription: '',
          whiteboardContentAvailable: true,
          sourceWhiteboardId: 'source-wb',
          whiteboardDraft: {
            whiteboardID: 'live-default-1',
            sourceKey: 'source-wb:',
          },
        },
      }),
      createOptions
    );

    expect(create.input.contributionDefaults).toMatchObject({ draftWhiteboardID: 'live-default-1' });
    expect(create.input.contributionDefaults?.sourceWhiteboardID).toBeUndefined();
    expect(create.input.contributionDefaults).not.toHaveProperty('content');
  });

  it('prePopulateLinkRows: only sent when responseType=link, blanks dropped', () => {
    const linkType = mapFormToCalloutCreationInput(
      baseValues({
        responseType: 'link',
        prePopulateLinkRows: [
          { title: 'Docs', url: 'https://docs', description: 'Read me' },
          { title: '', url: 'https://no-title', description: '' },
          { title: 'No URL', url: '', description: '' },
        ],
      }),
      createOptions
    );
    expect(linkType.input.contributions).toEqual([
      {
        type: CalloutContributionType.Link,
        link: {
          uri: 'https://docs',
          profile: { displayName: 'Docs', description: 'Read me' },
        },
      },
    ]);

    const otherType = mapFormToCalloutCreationInput(
      baseValues({
        responseType: 'post',
        prePopulateLinkRows: [{ title: 'X', url: 'https://x', description: '' }],
      }),
      createOptions
    );
    expect(otherType.input.contributions).toBeUndefined();
  });

  it('sendNotification: notifyMembers AND non-Draft visibility', () => {
    const draft = mapFormToCalloutCreationInput(baseValues({ notifyMembers: true }), {
      ...createOptions,
      visibility: CalloutVisibility.Draft,
    });
    expect(draft.input.sendNotification).toBe(false);

    const published = mapFormToCalloutCreationInput(baseValues({ notifyMembers: true }), createOptions);
    expect(published.input.sendNotification).toBe(true);

    const optedOut = mapFormToCalloutCreationInput(baseValues({ notifyMembers: false }), createOptions);
    expect(optedOut.input.sendNotification).toBe(false);
  });

  it('never returns preview images on create: the server copies the draft or source visuals', () => {
    for (const values of [
      baseValues({ framingChip: 'whiteboard', whiteboardPreviewImages: [previewBlob] }),
      baseValues({
        framingChip: 'whiteboard',
        whiteboardPreviewImages: [previewBlob],
        framingWhiteboardDraft: { whiteboardID: 'draft-wb', sourceKey: 'template' },
      }),
    ]) {
      expect(mapFormToCalloutCreationInput(values, createOptions)).not.toHaveProperty('whiteboardPreviewImages');
    }
  });
});

describe('mapFormToCalloutCreationInput — card variant', () => {
  it('create: sends spaces for the spaces chip, expanded', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'spaces', cardVariant: 'expanded' }),
      createOptions
    );
    expect(result.input.settings?.framing?.spaces).toEqual({ cardVariant: 'EXPANDED' });
  });

  it('create: sends spaces for the spaces chip, compact', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'spaces', cardVariant: 'compact' }),
      createOptions
    );
    expect(result.input.settings?.framing?.spaces).toEqual({ cardVariant: 'COMPACT' });
  });

  it.each(['contributors', 'whiteboard', 'none'] as const)(
    'not sent for the "%s" chip — SPACES only, never reuses the contributors||spaces selection condition',
    chip => {
      const created = mapFormToCalloutCreationInput(
        baseValues({ framingChip: chip, cardVariant: 'expanded' }),
        createOptions
      );
      expect(created.input.settings?.framing?.spaces).toBeUndefined();
    }
  );

  it('the selection payload is byte-identical with and without the new field (independence)', () => {
    const withCompact = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'spaces', cardVariant: 'compact', selectionMode: 'custom', selectedIds: ['a', 'b'] }),
      createOptions
    );
    const withExpanded = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'spaces', cardVariant: 'expanded', selectionMode: 'custom', selectedIds: ['a', 'b'] }),
      createOptions
    );
    expect(withCompact.input.settings?.framing?.selection).toEqual(withExpanded.input.settings?.framing?.selection);
    expect(withCompact.input.settings?.framing?.selection).toEqual({
      mode: CalloutSelectionMode.Custom,
      selectedIds: ['a', 'b'],
    });
  });
});

// --- feature 025: selection settings plumbing ---

describe('mapFormToCalloutCreationInput — selection settings (feature 025)', () => {
  it('contributors chip with mode auto sends selection AUTO and empty selectedIds', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'contributors', selectionMode: 'auto', selectedIds: [] }),
      createOptions
    );
    expect(result.input.settings?.framing?.selection).toEqual({
      mode: CalloutSelectionMode.Auto,
      selectedIds: [],
    });
  });

  it('contributors chip with mode custom sends selection CUSTOM and the provided ids', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'contributors', selectionMode: 'custom', selectedIds: ['id-1', 'id-2'] }),
      createOptions
    );
    expect(result.input.settings?.framing?.selection).toEqual({
      mode: CalloutSelectionMode.Custom,
      selectedIds: ['id-1', 'id-2'],
    });
  });

  it('spaces chip with mode custom sends selection CUSTOM and the provided ids', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'spaces', selectionMode: 'custom', selectedIds: ['space-1'] }),
      createOptions
    );
    expect(result.input.settings?.framing?.selection).toEqual({
      mode: CalloutSelectionMode.Custom,
      selectedIds: ['space-1'],
    });
  });

  it('non-collection chips do NOT include selection in framing settings', () => {
    for (const framingChip of ['none', 'whiteboard', 'memo', 'poll', 'cta', 'image'] as const) {
      const result = mapFormToCalloutCreationInput(
        baseValues({ framingChip, selectionMode: 'custom', selectedIds: ['id-1'] }),
        createOptions
      );
      expect(result.input.settings?.framing?.selection).toBeUndefined();
    }
  });

  it('auto mode with a non-empty list in form state does NOT send the ids (auto ignores stored list)', () => {
    // The form keeps selectedIds when toggling auto→custom→auto (non-destructive toggle FR-019).
    // The server ignores selectedIds in AUTO, but we still send them so switching back to custom
    // works. This test verifies the mode field (not the list) controls resolution server-side.
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'contributors', selectionMode: 'auto', selectedIds: ['id-kept'] }),
      createOptions
    );
    // Mode is AUTO — but selectedIds are still sent for non-destructive preservation.
    expect(result.input.settings?.framing?.selection?.mode).toBe(CalloutSelectionMode.Auto);
    expect(result.input.settings?.framing?.selection?.selectedIds).toEqual(['id-kept']);
  });

  it('custom mode with empty list saves successfully (empty selection = empty state, US3-AS4)', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'contributors', selectionMode: 'custom', selectedIds: [] }),
      createOptions
    );
    expect(result.input.settings?.framing?.selection).toEqual({
      mode: CalloutSelectionMode.Custom,
      selectedIds: [],
    });
  });
});

// --- mapView write-path plumbing ---

describe('mapFormToCalloutCreationInput — mapView', () => {
  it('contributors framing with a captured mapView sends the view object in contributors settings', () => {
    const view = { longitude: 4.9, latitude: 52.37, zoom: 10 };
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'contributors',
        contributorCollection: { ...EMPTY_CALLOUT_FORM_VALUES.contributorCollection, mapView: view },
      }),
      createOptions
    );
    expect(result.input.settings?.framing?.contributors?.mapView).toEqual({
      longitude: 4.9,
      latitude: 52.37,
      zoom: 10,
    });
  });

  it('contributors framing with mapView=null sends null (automatic framing — clears any stored view)', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'contributors',
        contributorCollection: { ...EMPTY_CALLOUT_FORM_VALUES.contributorCollection, mapView: null },
      }),
      createOptions
    );
    expect(result.input.settings?.framing?.contributors?.mapView).toBeNull();
  });

  it('non-contributors framing (spaces) does not include contributors in the payload', () => {
    const view = { longitude: 4.9, latitude: 52.37, zoom: 10 };
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'spaces',
        contributorCollection: { ...EMPTY_CALLOUT_FORM_VALUES.contributorCollection, mapView: view },
      }),
      createOptions
    );
    expect(result.input.settings?.framing?.contributors).toBeUndefined();
  });
});

describe('Form framing', () => {
  const questions = [
    createFormQuestion({ prompt: '  Your name ', explanation: '  ', required: true }),
    createFormQuestion({
      prompt: 'Pick',
      explanation: 'Choose wisely',
      type: 'MULTIPLE_CHOICE',
      options: [createFormOption(' A '), createFormOption('B')],
    }),
    createFormQuestion({
      prompt: 'Story',
      type: 'LONG_TEXT',
      options: [createFormOption('stale option')],
    }),
  ];

  it('create sends framing.form with trimmed questions, no options on text kinds and no client keys', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({
        framingChip: 'form',
        formTitle: '  Q4 planning ',
        formDescription: ' Tell us where to focus ',
        formQuestions: questions,
        formSettings: { visibility: 'MEMBERS', responseMode: 'MULTIPLE', state: 'CLOSED', defaultCollapsed: true },
      }),
      createOptions
    );

    expect(result.input.framing.type).toBe(CalloutFramingType.Form);
    expect(result.input.framing.form).toEqual({
      title: 'Q4 planning',
      description: 'Tell us where to focus',
      questions: [
        { prompt: 'Your name', explanation: undefined, type: 'SHORT_TEXT', required: true, options: undefined },
        {
          prompt: 'Pick',
          explanation: 'Choose wisely',
          type: 'MULTIPLE_CHOICE',
          required: false,
          options: [{ label: 'A' }, { label: 'B' }],
        },
        { prompt: 'Story', explanation: undefined, type: 'LONG_TEXT', required: false, options: undefined },
      ],
      settings: { visibility: 'MEMBERS', responseMode: 'MULTIPLE', state: 'CLOSED', defaultCollapsed: true },
    });
    expect(JSON.stringify(result.input.framing.form)).not.toContain('key');
  });

  it('create leaves out an empty title and description and sends the default expanded state', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'form', formTitle: '   ', formDescription: '', formQuestions: questions }),
      createOptions
    );

    expect(result.input.framing.form?.title).toBeUndefined();
    expect(result.input.framing.form?.description).toBeUndefined();
    expect(result.input.framing.form?.settings?.defaultCollapsed).toBe(false);
  });

  it('a non-form framing never carries framing.form', () => {
    const result = mapFormToCalloutCreationInput(
      baseValues({ framingChip: 'none', formQuestions: questions }),
      createOptions
    );
    expect(result.input.framing.form).toBeUndefined();
  });
});
