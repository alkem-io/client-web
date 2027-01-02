import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const sortOrderOptions = vi.fn();
const gate = vi.hoisted(() => ({ canSaveAsTemplate: true, entitledToSaveAsTemplate: true }));
const menuVisibility = vi.hoisted(() => vi.fn((_input: { canBeSavedAsTemplate: boolean }) => ({})));
const saveAs = vi.hoisted(() => ({ args: vi.fn(), openSaveAs: vi.fn(), menu: vi.fn() }));
const legacyContent = vi.hoisted(() => vi.fn());

vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  // The legacy CalloutContent read is not served natively (422); the save-as prefill must not ask it.
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useCalloutFormSummaryQuery: () => ({ data: undefined }),
  useSpaceReorderLayoutPostsMutation: (options: unknown) => {
    sortOrderOptions(options);
    return [vi.fn(), { loading: false }];
  },
}));
// The sort dialog's responses are the callout post's children in the page's space tree.
vi.mock('@/domain/space/hooks/useSpacePage', () => ({ usePostResponses: () => ({ responses: [] }) }));
vi.mock('@/domain/collaboration/callout/utils/useCalloutManager', () => ({
  useCalloutManager: () => ({ changeCalloutVisibility: vi.fn(), deleteCallout: vi.fn() }),
}));
vi.mock('@/domain/space/context/useSpace', () => ({ useSpace: () => ({ space: { levelZeroSpaceId: 'space-1' } }) }));
vi.mock('@/domain/space/hooks/useSpacePermissionsAndEntitlements', () => ({
  default: () => ({
    permissions: { canSaveAsTemplate: gate.canSaveAsTemplate },
    entitlements: { entitledToSaveAsTemplate: gate.entitledToSaveAsTemplate },
    loading: false,
  }),
}));
vi.mock('@/main/crdPages/templates/useSaveAsTemplate', () => ({
  useSaveAsTemplate: (args: unknown) => {
    saveAs.args(args);
    return { openSaveAs: saveAs.openSaveAs, form: {} };
  },
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('./deriveCalloutMenuVisibility', () => ({ deriveCalloutMenuVisibility: menuVisibility }));
vi.mock('./dataMappers/mapCalloutToDeletionSummary', () => ({ mapCalloutToDeletionSummary: () => ({}) }));
vi.mock('@/crd/components/callout/CalloutContextMenu', () => ({
  CalloutContextMenu: (props: { onSaveAsTemplate?: () => void }) => {
    saveAs.menu(props);
    return null;
  },
}));
vi.mock('@/crd/components/callout/CalloutContributionsSortDialog', () => ({
  CalloutContributionsSortDialog: () => null,
}));
vi.mock('@/crd/components/callout/CalloutVisibilityChangeDialog', () => ({
  CalloutVisibilityChangeDialog: () => null,
}));
vi.mock('@/crd/components/dialogs/DeleteCalloutDialog', () => ({ DeleteCalloutDialog: () => null }));
vi.mock('@/crd/components/templates/TemplateFormDialog', () => ({ TemplateFormDialog: () => null }));
vi.mock('./CalloutEditConnector', () => ({ CalloutEditConnector: () => null }));
vi.mock('./CollaboraFramingReplaceConnector', () => ({ CollaboraFramingReplaceConnector: () => null }));
vi.mock('./TaskBoardColumnsConnector', () => ({ TaskBoardColumnsConnector: () => null }));

import { CalloutSettingsConnector } from './CalloutSettingsConnector';

describe('CalloutSettingsConnector', () => {
  it("leaves a refused contribution sort to the global error handler, which shows the server's reason", () => {
    const callout = {
      id: 'callout-1',
      framing: { profile: { displayName: 'Callout' } },
      settings: { visibility: 'PUBLISHED', contribution: { enabled: true } },
      contributions: [],
    };
    render(<CalloutSettingsConnector callout={callout as never} />);

    expect(sortOrderOptions.mock.calls[0][0]).toBeUndefined();
  });
});

// Upstream useCalloutDetails.test.ts:51-79, at the gate's new place: Save as template follows the space's permission
// and its entitlement, whatever the framing.
describe('CalloutSettingsConnector — save as template', () => {
  const renderWith = (framingType: string) => {
    menuVisibility.mockClear();
    render(
      <CalloutSettingsConnector
        callout={
          {
            id: 'callout-1',
            framing: { type: framingType, profile: { displayName: 'Callout' } },
            settings: { visibility: 'PUBLISHED', contribution: { enabled: true } },
            contributions: [],
          } as never
        }
      />
    );
    return menuVisibility.mock.calls.at(-1)?.[0].canBeSavedAsTemplate;
  };

  it.each(['POLL', 'FORM', 'NONE'])('offers it for a %s post when the space allows it', framingType => {
    gate.canSaveAsTemplate = true;
    gate.entitledToSaveAsTemplate = true;
    expect(renderWith(framingType)).toBe(true);
  });

  it.each(['POLL', 'FORM'])('follows the space permission for a %s post: no permission, no offer', framingType => {
    gate.canSaveAsTemplate = false;
    gate.entitledToSaveAsTemplate = true;
    expect(renderWith(framingType)).toBe(false);
  });

  it('follows the entitlement for a form post', () => {
    gate.canSaveAsTemplate = true;
    gate.entitledToSaveAsTemplate = false;
    expect(renderWith('FORM')).toBe(false);
  });
});

// WP-W5A: the callout is captured by id into the top-level space's library (native createTemplate(kind: POST, source)).
describe('CalloutSettingsConnector — save as template captures the callout', () => {
  it('opens the save-as dialog prefilled from the page callout, with its id and the top-level library', async () => {
    gate.canSaveAsTemplate = true;
    gate.entitledToSaveAsTemplate = true;
    menuVisibility.mockImplementation(() => ({ showSaveAsTemplate: true, saveAsTemplateDisabled: false }));
    render(
      <CalloutSettingsConnector
        callout={
          {
            id: 'callout-1',
            framing: {
              type: 'NONE',
              profile: { displayName: 'Callout', description: 'About', tagset: { tags: ['a'] } },
            },
            settings: {
              visibility: 'PUBLISHED',
              contribution: {
                enabled: true,
                allowedTypes: ['POST'],
                canAddContributions: 'MEMBERS',
                commentsEnabled: true,
              },
              framing: { commentsEnabled: true },
            },
            contributionDefaults: { defaultDisplayName: 'Reply', postDescription: 'Say it' },
            contributions: [],
          } as never
        }
      />
    );
    expect(saveAs.args).toHaveBeenLastCalledWith(expect.objectContaining({ scopeId: 'space-1' }));
    saveAs.menu.mock.calls.at(-1)?.[0].onSaveAsTemplate?.();
    await waitFor(() => expect(saveAs.openSaveAs).toHaveBeenCalledOnce());
    expect(saveAs.openSaveAs.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        kind: 'callout',
        calloutId: 'callout-1',
        calloutBody: expect.objectContaining({
          title: 'Callout',
          description: 'About',
          tags: ['a'],
          framingCommentsEnabled: true,
          responseTypes: ['post'],
          contributionCommentsEnabled: true,
          contributionDefaults: expect.objectContaining({ defaultDisplayName: 'Reply', postDescription: 'Say it' }),
          selectionMode: 'auto',
        }),
      })
    );
    expect(legacyContent).not.toHaveBeenCalled();
    menuVisibility.mockImplementation(() => ({}));
  });

  const openSaveAsFor = async (framing: Record<string, unknown>) => {
    saveAs.openSaveAs.mockClear();
    menuVisibility.mockImplementation(() => ({ showSaveAsTemplate: true, saveAsTemplateDisabled: false }));
    render(
      <CalloutSettingsConnector
        callout={
          {
            id: 'callout-1',
            framing: { profile: { displayName: 'Callout' }, ...framing },
            settings: {
              visibility: 'PUBLISHED',
              contribution: { enabled: true, allowedTypes: [], canAddContributions: 'MEMBERS', commentsEnabled: true },
              framing: { commentsEnabled: true },
            },
            contributionDefaults: {},
            contributions: [],
          } as never
        }
      />
    );
    saveAs.menu.mock.calls.at(-1)?.[0].onSaveAsTemplate?.();
    await waitFor(() => expect(saveAs.openSaveAs).toHaveBeenCalledOnce());
    menuVisibility.mockImplementation(() => ({}));
    return saveAs.openSaveAs.mock.calls[0][0].calloutBody;
  };

  // Without its options the dialog's own validation refuses the save, and nothing is captured.
  it('prefills a poll post with its options and settings, in their stored order', async () => {
    const body = await openSaveAsFor({
      type: 'POLL',
      poll: {
        id: 'poll-1',
        title: 'Which day?',
        options: [
          { id: 'o-2', text: 'Friday', sortOrder: 2 },
          { id: 'o-1', text: 'Monday', sortOrder: 1 },
        ],
        settings: {
          maxResponses: 0,
          allowContributorsAddOptions: true,
          resultsVisibility: 'HIDDEN',
          resultsDetail: 'COUNT',
        },
      },
    });
    expect(body).toMatchObject({
      framingChip: 'poll',
      pollQuestion: 'Which day?',
      pollOptions: [
        { id: 'o-1', text: 'Monday' },
        { id: 'o-2', text: 'Friday' },
      ],
      pollAllowMultiple: true,
      pollAllowCustomOptions: true,
      pollHideResultsUntilVoted: true,
      pollShowVoterAvatars: false,
      selectionMode: 'auto',
      selectedIds: [],
    });
  });

  it('prefills a form post with its title, questions and settings', async () => {
    const body = await openSaveAsFor({
      type: 'FORM',
      form: {
        id: 'form-1',
        title: 'Sign-up',
        description: 'Tell us',
        questions: [
          { id: 'q-1', prompt: 'Your name?', type: 'SHORT_TEXT', required: true },
          {
            id: 'q-2',
            prompt: 'Topic?',
            type: 'SINGLE_CHOICE',
            required: false,
            options: [{ id: 'opt-1', label: 'Design' }],
          },
        ],
        settings: { visibility: 'MEMBERS', responseMode: 'MULTIPLE', state: 'OPEN', defaultCollapsed: true },
      },
    });
    expect(body).toMatchObject({
      framingChip: 'form',
      formTitle: 'Sign-up',
      formDescription: 'Tell us',
      formQuestions: [
        { id: 'q-1', prompt: 'Your name?', type: 'SHORT_TEXT', required: true },
        { id: 'q-2', prompt: 'Topic?', type: 'SINGLE_CHOICE', options: [{ id: 'opt-1', label: 'Design' }] },
      ],
      formSettings: { visibility: 'MEMBERS', responseMode: 'MULTIPLE', state: 'OPEN', defaultCollapsed: true },
    });
  });

  it('keeps the memo body of a memo post in the prefill', async () => {
    const body = await openSaveAsFor({ type: 'MEMO', memo: { id: 'memo-1', markdown: '# Notes' } });
    expect(body).toMatchObject({ framingChip: 'memo', memoMarkdown: '# Notes' });
  });
});
