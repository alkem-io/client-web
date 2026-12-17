import { describe, expect, it, vi } from 'vitest';
import { type CalloutFormValues, EMPTY_CALLOUT_FORM_VALUES } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import { calloutEditsToPostUpdate, capturedTemplatePostUpdate } from '../calloutTemplateEdits';

const base = (patch: Partial<CalloutFormValues> = {}): CalloutFormValues => ({
  ...EMPTY_CALLOUT_FORM_VALUES,
  ...patch,
});

describe('calloutEditsToPostUpdate (USER 2026-12-03 "Keep it editable")', () => {
  it('writes nothing for an unchanged dialog', () => {
    expect(calloutEditsToPostUpdate(base(), base())).toEqual({ edit: {}, unsaved: [] });
  });

  it('maps closed responses to accept_new false and members to who members', () => {
    const closed = calloutEditsToPostUpdate(base({ allowedActors: { members: false, admins: false } }), base());
    expect(closed.edit.responsePolicy).toEqual({ accept_new: false });
    const members = calloutEditsToPostUpdate(
      base({ allowedActors: { members: true, admins: true } }),
      base({ allowedActors: { members: false, admins: true } })
    );
    expect(members.edit.responsePolicy).toEqual({ accept_new: true, who: 'members' });
  });

  it('writes post response defaults as display_name and description', () => {
    const initial = base({ responseTypes: ['post'] });
    const values = base({
      responseTypes: ['post'],
      contributionDefaults: {
        ...initial.contributionDefaults,
        defaultDisplayName: 'Idea',
        postDescription: 'Describe it',
      },
    });
    const { edit, unsaved } = calloutEditsToPostUpdate(values, initial);
    expect(edit.responseDefaults).toEqual({ display_name: 'Idea', description: 'Describe it' });
    expect(unsaved).toEqual([]);
  });

  it('writes the changed default text of a collection of memos', () => {
    const initial = base({
      responseTypes: ['memo'],
      contributionDefaults: {
        ...EMPTY_CALLOUT_FORM_VALUES.contributionDefaults,
        defaultDisplayName: 'Note',
        postDescription: 'Original default text',
      },
    });
    const values = base({
      responseTypes: ['memo'],
      contributionDefaults: { ...initial.contributionDefaults, postDescription: 'Changed default text' },
    });
    const { edit, unsaved } = calloutEditsToPostUpdate(values, initial);
    expect(edit.responseDefaults).toEqual({ display_name: 'Note', description: 'Changed default text' });
    expect(unsaved).toEqual([]);
  });

  it("copies an edited whiteboard default's draft into the response-default document, with its name", () => {
    const initial = base({ responseTypes: ['whiteboard'] });
    const values = base({
      responseTypes: ['whiteboard'],
      contributionDefaults: {
        ...initial.contributionDefaults,
        defaultDisplayName: 'Board',
        whiteboardDraft: { whiteboardID: 'draft-1', sourceKey: ':callout-1' },
        whiteboardContentAvailable: true,
      },
    });
    const { edit, unsaved } = calloutEditsToPostUpdate(values, initial);
    expect(edit.responseDefaults).toEqual({
      display_name: 'Board',
      description: '',
      document: { docType: 'EXCALIDRAW', sourceDocument: 'draft-1' },
    });
    expect(unsaved).toEqual([]);
  });

  it('copies a chosen template whiteboard alone, and removes a cleared default', () => {
    const initial = base({
      responseTypes: ['whiteboard'],
      contributionDefaults: { ...base().contributionDefaults, whiteboardContentAvailable: true },
    });
    const chosen = calloutEditsToPostUpdate(
      base({
        responseTypes: ['whiteboard'],
        contributionDefaults: { ...initial.contributionDefaults, sourceWhiteboardId: 'template-board' },
      }),
      initial
    );
    expect(chosen.edit.responseDefaults).toEqual({
      document: { docType: 'EXCALIDRAW', sourceDocument: 'template-board' },
    });
    const cleared = calloutEditsToPostUpdate(
      base({
        responseTypes: ['whiteboard'],
        contributionDefaults: {
          ...initial.contributionDefaults,
          whiteboardContentAvailable: false,
          clearWhiteboardContent: true,
        },
      }),
      initial
    );
    expect(cleared).toEqual({ edit: { responseDefaults: { document: null } }, unsaved: [] });
  });

  it('keeps a source callout default as unsaved', () => {
    const initial = base({ responseTypes: ['whiteboard'] });
    const { edit, unsaved } = calloutEditsToPostUpdate(
      base({
        responseTypes: ['whiteboard'],
        contributionDefaults: { ...initial.contributionDefaults, sourceCalloutId: 'callout-2' },
      }),
      initial
    );
    expect(edit.responseDefaults).toBeUndefined();
    expect(unsaved).toEqual(['contributionDefaults']);
  });

  it('only updates the captured whiteboard default when replaced or cleared', async () => {
    const initial = base({
      title: 'Callout',
      responseTypes: ['whiteboard'],
      contributionDefaults: {
        ...base().contributionDefaults,
        sourceWhiteboardId: 'original-board',
        whiteboardContentAvailable: true,
      },
    });
    const defaults = { ...initial.contributionDefaults, defaultDisplayName: 'Renamed' };
    const upload = { gallery: vi.fn(), office: vi.fn() };
    const renamed = await capturedTemplatePostUpdate({ ...initial, contributionDefaults: defaults }, initial, upload);
    expect(renamed.responseDefaults).toEqual({ display_name: 'Renamed', description: '' });

    const replaced = await capturedTemplatePostUpdate(
      { ...initial, contributionDefaults: { ...defaults, sourceWhiteboardId: 'replacement-board' } },
      initial,
      upload
    );
    expect(replaced.responseDefaults?.document).toEqual({ docType: 'EXCALIDRAW', sourceDocument: 'replacement-board' });

    const cleared = await capturedTemplatePostUpdate(
      { ...initial, contributionDefaults: { ...defaults, clearWhiteboardContent: true } },
      initial,
      upload
    );
    expect(cleared.responseDefaults?.document).toBeNull();
  });

  it('clears captured board framing through its selector and keeps the board and its admission', async () => {
    const initial = base({ title: 'Board', taskBoard: true, framingChip: 'whiteboard', responseTypes: ['post'] });
    const cleared = { ...initial, framingChip: 'none' } as const;

    const edit = await capturedTemplatePostUpdate(cleared, initial, {
      gallery: vi.fn(),
      office: vi.fn(),
    });

    expect(edit).toEqual({ content: { board_framing: 'text' } });
  });

  it("copies an edited framing whiteboard's draft into the content document", () => {
    const { edit, unsaved } = calloutEditsToPostUpdate(
      base({ framingChip: 'whiteboard', framingWhiteboardDraft: { whiteboardID: 'draft-2', sourceKey: 'wb-1:' } }),
      base({ framingChip: 'whiteboard' })
    );
    expect(edit.content).toEqual({ document: { docType: 'EXCALIDRAW', sourceDocument: 'draft-2' } });
    expect(unsaved).toEqual([]);
  });

  it('writes the settings of a spaces and a contributors post in their declared shape', () => {
    const spaces = calloutEditsToPostUpdate(
      base({ framingChip: 'spaces', cardVariant: 'expanded' }),
      base({ framingChip: 'spaces', cardVariant: 'compact' })
    );
    expect(spaces.edit.settings).toEqual({ card_variant: 'expanded' });
    const initial = base({ framingChip: 'contributors' });
    const contributors = calloutEditsToPostUpdate(
      base({
        framingChip: 'contributors',
        contributorCollection: {
          types: ['user', 'virtualContributor'],
          defaultType: 'user',
          defaultView: 'list',
          mapView: null,
        },
      }),
      initial
    );
    expect(contributors.edit.settings).toEqual({
      types: ['user', 'virtual_contributor'],
      default_type: 'user',
      view: 'list',
    });
  });

  it('writes a call-to-action link and a poll question as content', () => {
    const link = calloutEditsToPostUpdate(
      base({ framingChip: 'cta', linkUrl: 'https://example.org', linkDisplayName: 'Go' }),
      base({ framingChip: 'cta' })
    );
    expect(link.edit.content).toEqual({ uri: 'https://example.org', title: 'Go' });
    const poll = calloutEditsToPostUpdate(
      base({ framingChip: 'poll', pollQuestion: 'Why?' }),
      base({ framingChip: 'poll' })
    );
    expect(poll.edit.content).toEqual({ question: 'Why?' });
  });

  it('an edited poll sends its question; its options are written beside the post and its settings never change', () => {
    const initial = base({ framingChip: 'poll', pollQuestion: 'Q', pollOptions: [{ id: 'o1', text: 'A' }] });
    const { edit, unsaved } = calloutEditsToPostUpdate(
      { ...initial, pollQuestion: 'Why?', pollOptions: [{ id: 'o1', text: 'A' }, { text: 'B' }] },
      initial
    );
    expect(edit).toEqual({ content: { question: 'Why?' } });
    expect(unsaved).toEqual(['pollOptions']);
  });

  it('reports a changed framing kind, poll options and a memo draft as unsaved', () => {
    const { edit, unsaved } = calloutEditsToPostUpdate(
      base({ framingChip: 'poll', pollQuestion: 'Q', memoMarkdown: 'draft', pollAllowMultiple: true }),
      base()
    );
    expect(edit.content).toBeUndefined();
    expect(unsaved).toEqual(
      expect.arrayContaining(['framingChip', 'pollQuestion', 'memoMarkdown', 'pollAllowMultiple'])
    );
  });

  it('ignores the create-time notification switch', () => {
    expect(calloutEditsToPostUpdate(base({ notifyMembers: !EMPTY_CALLOUT_FORM_VALUES.notifyMembers }), base())).toEqual(
      {
        edit: {},
        unsaved: [],
      }
    );
  });
});
