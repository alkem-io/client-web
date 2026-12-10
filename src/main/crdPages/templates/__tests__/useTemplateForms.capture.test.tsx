/** @vitest-environment jsdom */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// "Save as template" (WP-W5A): a subspace or callout is captured by the native createTemplate(scope, kind, source).
const harness = vi.hoisted(() => ({
  capture: vi.fn(),
  tag: vi.fn(),
  updateOptions: vi.fn(),
  updatePost: vi.fn(),
  resolveSource: vi.fn(),
  sourceDetails: vi.fn(),
  draft: vi.fn(),
  deleteDraft: vi.fn(),
  legacyCreate: vi.fn(),
  legacyCreateFromSpace: vi.fn(),
  notify: vi.fn(),
  handleError: vi.fn(),
}));

vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({ query: vi.fn(async () => ({ data: { node: null } })) }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useWhiteboardCreateDraftMutation: () => [vi.fn()],
  useCalloutCopyDocumentDraftMutation: () => [harness.draft],
  useWhiteboardDeleteDocumentMutation: () => [harness.deleteDraft],
  useWhiteboardDraftSourceDefaultLazyQuery: () => [vi.fn()],
  useRequestVisualUploadMutation: () => [vi.fn()],
  usePollAddOptionMutation: () => [vi.fn(), {}],
  usePollUpdateOptionsMutation: () => [vi.fn(), {}],
  useNativeDeleteManagedTemplateMutation: () => [vi.fn()],
  useNativeCreateManagedTemplateMutation: () => [vi.fn()],
  useNativeUpdateManagedTemplateMutation: (options: unknown) => {
    harness.updateOptions(options);
    return [harness.tag];
  },
  useSettingsSaveAsResolveSourceLazyQuery: () => [harness.resolveSource, {}],
  useSettingsCaptureTemplateMutation: () => [harness.capture],
  useSettingsUpdateSpaceTemplateMutation: () => [harness.tag],
  useSettingsUpdateTemplatePostMutation: () => [harness.updatePost],
}));
vi.mock('../settingsTemplates/useSettingsSaveSpaceAsTemplate', async importOriginal => ({
  ...(await importOriginal<typeof import('../settingsTemplates/useSettingsSaveSpaceAsTemplate')>()),
  loadLiveTemplateSource: harness.sourceDetails,
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) => (options ? `${key}:${options.count}` : key),
  }),
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useCreateReferenceOnProfileMutation: () => [vi.fn()],
  useCreateTemplateFromSpaceMutation: () => [harness.legacyCreateFromSpace],
  useCreateTemplateMutation: () => [harness.legacyCreate],
  useDeleteReferenceMutation: () => [vi.fn()],
  useDeleteTemplateMutation: () => [vi.fn()],
  useSpaceTemplateContentLazyQuery: () => [vi.fn(async () => ({ data: undefined }))],
  useUpdateCalloutTemplateMutation: () => [vi.fn()],
  useUpdateCommunityGuidelinesMutation: () => [vi.fn()],
  useUpdateTemplateFromSpaceMutation: () => [vi.fn()],
  useUpdateTemplateMutation: () => [vi.fn()],
  useUrlResolverLazyQuery: () => [vi.fn()],
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => harness.notify }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/hooks/useApolloErrorHandler')>()),
  useApolloErrorHandler: () => harness.handleError,
}));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: vi.fn() }),
}));
// The callout editor stand-in edits the body as a user would: a field updatePost carries, and one it does not.
vi.mock('@/main/crdPages/templates/CalloutTemplateForm', () => ({
  CalloutTemplateForm: ({
    form,
    framingWhiteboardDraft,
  }: {
    form: { setField: (key: string, value: unknown) => void };
    framingWhiteboardDraft: { materialize: () => Promise<unknown> };
  }) => (
    <>
      <button
        type="button"
        onClick={() => {
          form.setField('title', 'Edited title');
          form.setField('description', 'Edited description');
          form.setField('tags', ['edited']);
          form.setField('framingCommentsEnabled', false);
        }}
      >
        Edit body
      </button>
      <button
        type="button"
        onClick={() => {
          form.setField('framingChip', 'poll');
          form.setField('pollQuestion', 'A new question?');
          form.setField('pollOptions', [
            { id: 'a', text: 'First' },
            { id: 'b', text: 'Second' },
          ]);
        }}
      >
        Edit poll
      </button>
      <button
        type="button"
        onClick={() => {
          form.setField('allowedActors', { members: false, admins: true });
          form.setField('contributionCommentsEnabled', false);
        }}
      >
        Edit responses
      </button>
      <button
        type="button"
        onClick={() => {
          form.setField('framingChip', 'memo');
        }}
      >
        Select memo
      </button>
      <button type="button" onClick={() => form.setField('framingChip', 'whiteboard')}>
        Select whiteboard
      </button>
      <button type="button" onClick={() => void framingWhiteboardDraft.materialize()}>
        Open drawing or memo
      </button>
    </>
  ),
}));
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({ MarkdownEditor: () => null }));

import { CreateSpaceTemplateContentDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { EMPTY_CALLOUT_FORM_VALUES } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import { useTemplateForms } from '../useTemplateForms';

function Harness({ scopeId }: { scopeId?: string }) {
  const forms = useTemplateForms({ templatesSetId: undefined, scopeId });
  return (
    <>
      <button
        type="button"
        onClick={() =>
          forms.openCreateCallout({
            body: {
              ...EMPTY_CALLOUT_FORM_VALUES,
              title: 'Ideas',
              description: 'Ideas post',
              framingCommentsEnabled: true,
              editMeta: {
                framingProfileId: 'profile-1',
                originalReferenceIds: [],
                memoId: 'live-memo',
                whiteboardId: 'live-board',
              },
            },
            sourceId: 'callout-1',
          })
        }
      >
        Save callout
      </button>
      <button
        type="button"
        onClick={() =>
          forms.openCreatePrefilled({
            type: 'space',
            name: 'Sub',
            description: 'Sub template',
            tags: ['x'],
            recursive: false,
            sourceSpaceId: 'sub-1',
          })
        }
      >
        Save subspace
      </button>
      {['tpl-existing', 'tpl-other'].map(id => (
        <button
          key={id}
          type="button"
          onClick={() =>
            forms.openEdit(id, {
              type: 'space',
              name: 'Existing',
              description: 'Existing template',
              tags: ['existing'],
              recursive: false,
            })
          }
        >
          {id === 'tpl-existing' ? 'Edit space template' : 'Edit another space template'}
        </button>
      ))}
      <button
        type="button"
        onClick={() => forms.onCommonChange({ name: 'Ideas template', description: 'D', tags: [] })}
      >
        Name it
      </button>
      <span data-testid="dialog-open">{String(forms.open)}</span>
      {forms.perTypeFormSlot}
      <button type="button" onClick={forms.onSubmit}>
        Save
      </button>
      <button type="button" onClick={forms.onCancel}>
        Cancel
      </button>
    </>
  );
}

const captured = (id: string, omissions: { path: string; code: string }[] = []) => ({
  data: { createTemplate: { node: { id, body: { id: 'body-1' } }, omissions } },
});

const resolvedSource = {
  data: { resolve: { state: 'OK', remainder: [], node: { id: 'source-1', entityType: 'space' } } },
};
const sourceDetails = { canSaveAsTemplate: true, displayName: 'Selected space' };
const pickSource = () => {
  fireEvent.change(screen.getByRole('textbox', { name: 'form.space.urlLoader.description' }), {
    target: { value: '/spaces/selected' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'form.space.urlLoader.use' }));
};

describe('useTemplateForms — save as template captures the live source', () => {
  beforeEach(() => {
    for (const fn of Object.values(harness)) fn.mockReset();
    harness.capture.mockResolvedValue(captured('tpl-1'));
    harness.tag.mockImplementation(async ({ variables }) => ({
      data: { updateTemplate: { node: { id: variables.id }, omissions: [] } },
    }));
    harness.updatePost.mockResolvedValue({ data: {} });
    harness.sourceDetails.mockResolvedValue(undefined);
    harness.draft.mockResolvedValue({ data: { createDocument: { node: { id: 'memo-1' } } } });
  });

  it('refreshes the existing template only for a chosen source and drops all its cached preview pages', async () => {
    const cache = createV2Cache();
    const pages = [
      { template: 'tpl-existing' },
      { template: 'tpl-existing', after: 'cursor' },
      { template: 'tpl-other' },
    ];
    const query = CreateSpaceTemplateContentDocument;
    for (const variables of pages) {
      cache.writeQuery({
        query,
        variables,
        data: { subtree: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } } },
      });
    }
    harness.resolveSource.mockResolvedValue(resolvedSource);
    harness.sourceDetails.mockResolvedValue(sourceDetails);
    harness.tag.mockImplementation(async ({ variables }) => {
      const result = { data: { updateTemplate: { node: { id: variables.id }, omissions: [] } } };
      harness.updateOptions.mock.lastCall?.[0].update(cache, result, { variables });
      return result;
    });
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit space template' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByTestId('dialog-open')).toHaveTextContent('false'));
    expect(harness.tag.mock.calls[0][0].variables).not.toHaveProperty('source');
    expect(pages.map(variables => !!cache.readQuery({ query, variables }))).toEqual([true, true, true]);

    fireEvent.click(screen.getByRole('button', { name: 'Edit space template' }));
    pickSource();
    await screen.findByText('Selected space');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByTestId('dialog-open')).toHaveTextContent('false'));
    expect(harness.tag.mock.calls[1][0].variables).toMatchObject({
      id: 'tpl-existing',
      about: { displayName: 'Existing', description: 'Existing template' },
      tags: ['existing'],
      source: 'source-1',
      recursive: false,
    });
    expect(pages.map(variables => !!cache.readQuery({ query, variables }))).toEqual([false, false, true]);
    expect(harness.capture).not.toHaveBeenCalled();
  });

  it.each(['resolve', 'preview'])('discards a late %s result when another editor is open', async pending => {
    const resolution = Promise.withResolvers<typeof resolvedSource>();
    const preview = Promise.withResolvers<typeof sourceDetails>();
    harness.resolveSource.mockReturnValue(resolution.promise);
    harness.sourceDetails.mockReturnValue(preview.promise);
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit space template' }));
    pickSource();
    if (pending === 'preview') {
      await act(async () => resolution.resolve(resolvedSource));
      expect(harness.sourceDetails).toHaveBeenCalledOnce();
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(screen.getByTestId('dialog-open')).toHaveTextContent('false'));
      fireEvent.click(screen.getByRole('button', { name: 'Edit space template' }));
    } else {
      fireEvent.click(screen.getByRole('button', { name: 'Edit another space template' }));
    }
    await act(async () => {
      resolution.resolve(resolvedSource);
      preview.resolve(sourceDetails);
    });
    expect(harness.sourceDetails).toHaveBeenCalledTimes(pending === 'resolve' ? 0 : 1);
    expect(screen.queryByText('Selected space')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByTestId('dialog-open')).toHaveTextContent('false'));
    expect(harness.tag.mock.lastCall?.[0].variables).not.toHaveProperty('source');
  });

  it('captures an unchanged callout by id as a POST template and writes nothing else', async () => {
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Save callout' }));
    fireEvent.click(screen.getByRole('button', { name: 'Name it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.getByTestId('dialog-open')).toHaveTextContent('false'));
    expect(harness.capture).toHaveBeenCalledOnce();
    expect(harness.capture.mock.calls[0][0].variables).toEqual({
      scope: 'root-1',
      kind: 'POST',
      source: 'callout-1',
      recursive: true,
      about: { displayName: 'Ideas template', description: 'D' },
    });
    expect(harness.updatePost).not.toHaveBeenCalled();
    expect(harness.tag).not.toHaveBeenCalled();
    expect(harness.legacyCreate).not.toHaveBeenCalled();
    expect(harness.notify).not.toHaveBeenCalled();
  });

  it("writes the dialog's edits to the captured template's body post, never to the source callout", async () => {
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Save callout' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit body' }));
    fireEvent.click(screen.getByRole('button', { name: 'Name it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(harness.updatePost).toHaveBeenCalledOnce());
    expect(harness.updatePost.mock.calls[0][0].variables).toEqual({
      id: 'body-1',
      about: { displayName: 'Edited title', description: 'Edited description' },
      tags: ['edited'],
      commentsEnabled: false,
    });
    expect(harness.capture.mock.invocationCallOrder[0]).toBeLessThan(harness.updatePost.mock.invocationCallOrder[0]);
    await waitFor(() => expect(screen.getByTestId('dialog-open')).toHaveTextContent('false'));
    expect(harness.notify).not.toHaveBeenCalled();
  });

  it('writes the new poll framing and settings to the captured body together', async () => {
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Save callout' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit poll' }));
    fireEvent.click(screen.getByRole('button', { name: 'Name it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(harness.updatePost).toHaveBeenCalledOnce());
    expect(harness.updatePost.mock.calls[0][0].variables).toMatchObject({
      id: 'body-1',
      content: {
        templateBody: {
          kind: 'poll',
          poll: {
            settings: { question: 'A new question?' },
            values: [{ value: 'First' }, { value: 'Second' }],
          },
        },
      },
    });
    expect(harness.capture).toHaveBeenCalledOnce();
    expect(harness.notify).not.toHaveBeenCalled();
  });

  it("carries the dialog's response options to the captured body's response policy", async () => {
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Save callout' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit responses' }));
    fireEvent.click(screen.getByRole('button', { name: 'Name it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(harness.updatePost).toHaveBeenCalledOnce());
    expect(harness.updatePost.mock.calls[0][0].variables).toEqual({
      id: 'body-1',
      responsePolicy: { accept_new: true, who: 'admins', comments_on_responses: false },
    });
    expect(harness.notify).not.toHaveBeenCalled();
  });

  it.each([
    ['memo', 'RICHTEXT'],
    ['whiteboard', 'EXCALIDRAW'],
  ])('opens the server %s draft first and deletes it after the post edit commits', async (framing, docType) => {
    harness.updatePost.mockRejectedValueOnce(new Error('refused'));
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Save callout' }));
    fireEvent.click(screen.getByRole('button', { name: `Select ${framing}` }));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Open drawing or memo' })));
    expect(harness.draft.mock.lastCall?.[0].variables.input).toMatchObject({
      parent: 'root-1',
      draft: true,
      draftPurpose: 'TEMPLATE_DRAFT',
      docType,
      sourceDocument: framing === 'memo' ? 'live-memo' : 'live-board',
    });
    expect(harness.deleteDraft).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Name it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(harness.notify).toHaveBeenCalledWith('apollo.errors.generic', 'error'));
    expect(harness.deleteDraft).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(harness.updatePost).toHaveBeenCalledTimes(2));
    expect(harness.capture).toHaveBeenCalledOnce();
    expect(harness.draft).toHaveBeenCalledOnce();
    expect(harness.updatePost.mock.lastCall?.[0].variables).toMatchObject({
      id: 'body-1',
      content: { templateBody: { kind: 'document' }, document: { docType, sourceDocument: 'memo-1' } },
    });
    await waitFor(() => expect(harness.deleteDraft).toHaveBeenCalledWith({ variables: { id: 'memo-1' } }));
  });

  it.each(['unchanged', 'form edited', 'memo reopened'])(
    'retries draft cleanup with the form %s after the post edit commits',
    async change => {
      harness.deleteDraft.mockRejectedValueOnce(new Error('refused'));
      render(<Harness scopeId="root-1" />);
      fireEvent.click(screen.getByRole('button', { name: 'Save callout' }));
      fireEvent.click(screen.getByRole('button', { name: 'Select memo' }));
      await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Open drawing or memo' })));
      fireEvent.click(screen.getByRole('button', { name: 'Name it' }));
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => expect(harness.notify).toHaveBeenCalledWith('apollo.errors.generic', 'error'));
      expect(harness.updatePost).toHaveBeenCalledOnce();
      if (change === 'form edited') fireEvent.click(screen.getByRole('button', { name: 'Edit body' }));
      if (change === 'memo reopened') {
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Open drawing or memo' })));
      }
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => expect(screen.getByTestId('dialog-open')).toHaveTextContent('false'));
      expect(harness.capture).toHaveBeenCalledOnce();
      expect(harness.draft).toHaveBeenCalledOnce();
      expect(harness.deleteDraft).toHaveBeenCalledTimes(2);
      if (change === 'unchanged') {
        expect(harness.updatePost).toHaveBeenCalledOnce();
      } else {
        expect(harness.updatePost).toHaveBeenCalledTimes(2);
        const { variables } = harness.updatePost.mock.calls[1][0];
        if (change === 'form edited') {
          expect(variables.about).toEqual({ displayName: 'Edited title', description: 'Edited description' });
          expect(variables.content).toBeUndefined();
        } else {
          expect(variables.content).toEqual({ document: expect.objectContaining({ sourceDocument: 'memo-1' }) });
        }
      }
    }
  );

  it('keeps one captured template when its edit fails: the retry edits the same body and never captures again', async () => {
    harness.updatePost.mockRejectedValueOnce(new Error('refused'));
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Save callout' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit body' }));
    fireEvent.click(screen.getByRole('button', { name: 'Name it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(harness.notify).toHaveBeenCalledWith('apollo.errors.generic', 'error'));
    expect(screen.getByTestId('dialog-open')).toHaveTextContent('true');

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(harness.updatePost).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByTestId('dialog-open')).toHaveTextContent('false'));
    expect(harness.capture).toHaveBeenCalledOnce();
    expect(harness.updatePost.mock.calls.map(call => call[0].variables.id)).toEqual(['body-1', 'body-1']);
  });

  it('captures a subspace as a SPACE template with its recursion, then writes its tags', async () => {
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Save subspace' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(harness.tag).toHaveBeenCalledOnce());
    expect(harness.capture.mock.calls[0][0].variables).toEqual({
      scope: 'root-1',
      kind: 'SPACE',
      source: 'sub-1',
      recursive: false,
      about: { displayName: 'Sub', description: 'Sub template' },
    });
    expect(harness.tag.mock.calls[0][0].variables).toEqual({ id: 'tpl-1', tags: ['x'] });
    expect(harness.legacyCreateFromSpace).not.toHaveBeenCalled();
  });

  it('tells the user how many unreadable items the capture left out', async () => {
    harness.capture.mockResolvedValue(
      captured('tpl-1', [
        { path: 'n2', code: 'SUBSPACE_UNAVAILABLE' },
        { path: 'n3', code: 'POST_UNAVAILABLE' },
      ])
    );
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Save subspace' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(harness.notify).toHaveBeenCalledWith('saveAs.omitted:2', 'warning'));
  });

  it('keeps the dialog open and reports a refused capture', async () => {
    harness.capture.mockRejectedValue(new Error('CONFLICT: source changed during capture'));
    render(<Harness scopeId="root-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Save callout' }));
    fireEvent.click(screen.getByRole('button', { name: 'Name it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(harness.notify).toHaveBeenCalledWith('apollo.errors.generic', 'error'));
    expect(screen.getByTestId('dialog-open')).toHaveTextContent('true');
  });

  it('reports a capture with no template library instead of doing nothing', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Save subspace' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(harness.notify).toHaveBeenCalledWith('apollo.errors.generic', 'error'));
    expect(harness.capture).not.toHaveBeenCalled();
  });
});
