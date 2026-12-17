/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// A collaboration tool template made from scratch: createTemplate(scope, POST, blueprint), then the follow-up writes.
const harness = vi.hoisted(() => ({
  createTemplate: vi.fn(),
  updateTemplate: vi.fn(),
  updatePost: vi.fn(),
  draft: vi.fn(),
  deleteDraft: vi.fn(),
  importOffice: vi.fn(),
  notify: vi.fn(),
  evict: vi.fn(),
  onSaved: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => harness.notify }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({
    query: vi.fn(async () => ({ data: { node: null } })),
    cache: { evict: harness.evict, gc: vi.fn() },
  }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useCalloutCopyDocumentDraftMutation: () => [harness.draft],
  useRequestVisualUploadMutation: () => [vi.fn()],
  useWhiteboardCreateDraftMutation: () => [vi.fn()],
  useWhiteboardDeleteDocumentMutation: () => [harness.deleteDraft],
  useWhiteboardDraftSourceDefaultLazyQuery: () => [vi.fn()],
  useNativeDeleteManagedTemplateMutation: () => [vi.fn()],
  useNativeCreateManagedTemplateMutation: () => [harness.createTemplate],
  useNativeUpdateManagedTemplateMutation: () => [harness.updateTemplate],
  useSettingsSaveAsResolveSourceLazyQuery: () => [vi.fn(), {}],
  useSettingsCaptureTemplateMutation: () => [vi.fn()],
  useSettingsUpdateTemplatePostMutation: () => [harness.updatePost],
}));
vi.mock('@/main/crdPages/space/callout/useOfficeDocumentImport', async importOriginal => ({
  ...(await importOriginal<typeof import('@/main/crdPages/space/callout/useOfficeDocumentImport')>()),
  useOfficeDocumentImport: () => harness.importOffice,
}));
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({ MarkdownEditor: () => null }));

type Fields = Record<string, unknown>;
const edits: { current: Fields } = { current: {} };
// The callout editor stand-in fills the body as a user would.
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
          for (const [key, value] of Object.entries(edits.current)) form.setField(key, value);
        }}
      >
        Fill body
      </button>
      <button type="button" onClick={() => void framingWhiteboardDraft.materialize()}>
        Open memo
      </button>
    </>
  ),
}));

import { useTemplateForms } from '../useTemplateForms';

function Harness() {
  const forms = useTemplateForms({ templatesSetId: 'unused', scopeId: 'library-1', onSaved: harness.onSaved });
  return (
    <>
      <button type="button" onClick={() => forms.openCreate('callout')}>
        Create new
      </button>
      <button
        type="button"
        onClick={() => forms.onCommonChange({ name: 'Retro', description: 'A retrospective', tags: ['agile'] })}
      >
        Fill template
      </button>
      {forms.perTypeFormSlot}
      <button type="button" onClick={forms.onSubmit}>
        Save
      </button>
      <output>{forms.open ? 'open' : 'closed'}</output>
    </>
  );
}

const fillAndSave = async (body: Fields) => {
  edits.current = { title: 'What went well?', description: 'Share one thing', ...body };
  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'Create new' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fill template' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fill body' }));
};
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save' }));
const created = () => harness.createTemplate.mock.calls[0][0].variables;

describe('useTemplateForms: a collaboration tool template from scratch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    harness.createTemplate.mockResolvedValue({
      data: { createTemplate: { node: { id: 'template-1', body: { id: 'post-1' } } } },
    });
    harness.draft.mockResolvedValue({ data: { createDocument: { node: { id: 'draft-1' } } } });
    harness.importOffice.mockResolvedValue('office-draft-1');
  });

  it('creates the template with the blueprint of the form, then its tags, and closes', async () => {
    await fillAndSave({ responseTypes: ['post'] });
    save();
    await waitFor(() => expect(harness.onSaved).toHaveBeenCalled());

    expect(created()).toMatchObject({
      scope: 'library-1',
      kind: 'POST',
      about: { displayName: 'Retro', description: 'A retrospective' },
    });
    const [post] = created().blueprint.nodes;
    expect(post).toMatchObject({
      type: 'post',
      profile: { display_name: 'What went well?', description: 'Share one thing' },
      data: { content_kind: 'text', allowed_response_types: ['post'] },
    });
    expect(harness.updateTemplate).toHaveBeenCalledWith({ variables: { id: 'template-1', tags: ['agile'] } });
    expect(harness.updatePost).not.toHaveBeenCalled();
    expect(harness.notify).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe('closed');
    // The cached lists are dropped once, after the last write.
    expect(harness.evict.mock.invocationCallOrder[0]).toBeGreaterThan(
      harness.updateTemplate.mock.invocationCallOrder[0]
    );
  });

  it('carries a poll in the blueprint', async () => {
    await fillAndSave({
      framingChip: 'poll',
      pollQuestion: 'Which one?',
      pollOptions: [
        { id: 'a', text: 'First' },
        { id: 'b', text: 'Second' },
      ],
    });
    save();
    await waitFor(() => expect(harness.onSaved).toHaveBeenCalled());

    expect(created().blueprint.nodes[0].data.content_kind).toBe('poll');
    expect(created().blueprint.choiceSets[0]).toMatchObject({
      type: 'core.poll_option',
      settings: { question: 'Which one?' },
      values: [{ value: 'First' }, { value: 'Second' }],
    });
  });

  it('copies the memo the dialog drafted into the created template, then discards the draft', async () => {
    await fillAndSave({ framingChip: 'memo' });
    fireEvent.click(screen.getByRole('button', { name: 'Open memo' }));
    await waitFor(() => expect(harness.draft).toHaveBeenCalled());
    save();
    await waitFor(() => expect(harness.onSaved).toHaveBeenCalled());

    // A template's post adopts no draft: the blueprint asks for a blank memo.
    expect(created().blueprint.nodes[1]).toMatchObject({ type: 'document', data: { doc_type: 'richtext' } });
    expect(created().blueprint.nodes[1].adopt).toBeUndefined();
    expect(harness.updatePost.mock.calls[0][0].variables).toMatchObject({
      id: 'post-1',
      content: { document: { docType: 'RICHTEXT', sourceDocument: 'draft-1' } },
    });
    expect(harness.deleteDraft).toHaveBeenCalledWith({ variables: { id: 'draft-1' } });
  });

  it('copies a whiteboard default picked from a template into the created template', async () => {
    await fillAndSave({
      responseTypes: ['whiteboard'],
      contributionDefaults: { defaultDisplayName: '', postDescription: '', sourceWhiteboardId: 'template-board' },
    });
    save();
    await waitFor(() => expect(harness.onSaved).toHaveBeenCalled());

    expect(harness.updatePost.mock.calls[0][0].variables).toMatchObject({
      id: 'post-1',
      responseDefaults: { document: { docType: 'EXCALIDRAW', sourceDocument: 'template-board' } },
    });
    expect(harness.notify).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe('closed');
  });

  it('imports a staged office file into the created template', async () => {
    const file = new File([new Uint8Array(4)], 'plan.docx');
    await fillAndSave({ framingChip: 'document', collaboraUploadFile: file });
    save();
    await waitFor(() => expect(harness.onSaved).toHaveBeenCalled());

    expect(created().blueprint.nodes[1]).toMatchObject({ type: 'document', data: { doc_type: 'office_text' } });
    expect(harness.importOffice).toHaveBeenCalledWith('library-1', file, undefined, 'TEMPLATE_DRAFT');
    expect(harness.updatePost.mock.calls[0][0].variables).toMatchObject({
      id: 'post-1',
      content: { document: { docType: 'OFFICE_TEXT', sourceDocument: 'office-draft-1' } },
    });
  });

  it('sends the post tags and references no blueprint carries as a follow-up edit', async () => {
    await fillAndSave({
      tags: ['retro'],
      referenceRows: [{ id: 'r1', name: 'Guide', uri: 'https://example.org/guide', description: '' }],
    });
    save();
    await waitFor(() => expect(harness.onSaved).toHaveBeenCalled());

    expect(harness.updatePost).toHaveBeenCalledTimes(1);
    expect(harness.updatePost.mock.calls[0][0].variables).toMatchObject({
      id: 'post-1',
      tags: ['retro'],
      content: { templateBody: { links: [{ uri: 'https://example.org/guide', title: 'Guide' }] } },
    });
  });

  it('keeps the dialog open when a follow-up fails, and Save retries it without a second create', async () => {
    harness.updateTemplate.mockRejectedValueOnce(new Error('tags refused'));
    await fillAndSave({});
    save();
    await waitFor(() => expect(harness.notify).toHaveBeenCalledWith('apollo.errors.generic', 'error'));
    expect(screen.getByRole('status').textContent).toBe('open');
    expect(harness.onSaved).not.toHaveBeenCalled();

    save();
    await waitFor(() => expect(harness.onSaved).toHaveBeenCalled());
    expect(harness.createTemplate).toHaveBeenCalledTimes(1);
    expect(harness.updateTemplate).toHaveBeenCalledTimes(2);
  });
});
