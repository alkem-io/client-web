/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  createTemplate: vi.fn(),
  captureTemplate: vi.fn(),
  deleteTemplate: vi.fn(),
  updateTemplate: vi.fn(),
  notify: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => harness.notify }));
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({ query: vi.fn(async () => ({ data: { node: null } })) }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useCalloutCopyDocumentDraftMutation: () => [vi.fn()],
  useRequestVisualUploadMutation: () => [vi.fn()],
  useWhiteboardCreateDraftMutation: () => [vi.fn()],
  useWhiteboardDeleteDocumentMutation: () => [vi.fn()],
  useWhiteboardDraftSourceDefaultLazyQuery: () => [vi.fn()],
  useNativeCreateManagedTemplateMutation: () => [harness.createTemplate],
  useNativeDeleteManagedTemplateMutation: () => [harness.deleteTemplate],
  useNativeUpdateManagedTemplateMutation: () => [harness.updateTemplate],
  useSettingsSaveAsResolveSourceLazyQuery: () => [vi.fn(), {}],
  useSettingsCaptureTemplateMutation: () => [harness.captureTemplate],
  useSettingsUpdateSpaceTemplateMutation: () => [vi.fn()],
  useSettingsUpdateTemplatePostMutation: () => [vi.fn()],
  usePublicWhiteboardDocumentQuery: ({ variables: { id }, skip }: { variables: { id: string }; skip: boolean }) => ({
    data: skip ? undefined : { node: { __typename: 'Document', id, can: { edit: true, share: false } } },
  }),
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useCreateReferenceOnProfileMutation: () => [vi.fn()],
  useCreateTemplateFromSpaceMutation: () => [vi.fn()],
  useCreateTemplateMutation: () => [harness.createTemplate],
  useDeleteTemplateMutation: () => [harness.deleteTemplate],
  useDeleteReferenceMutation: () => [vi.fn()],
  useSpaceTemplateContentLazyQuery: () => [vi.fn()],
  useUpdateCalloutTemplateMutation: () => [vi.fn()],
  useUpdateCommunityGuidelinesMutation: () => [vi.fn()],
  useUpdateTemplateFromSpaceMutation: () => [vi.fn()],
  useUpdateTemplateMutation: () => [harness.updateTemplate],
  useUrlResolverLazyQuery: () => [vi.fn()],
}));

vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: vi.fn() }),
}));

vi.mock('@/main/crdPages/space/hooks/useCrdCalloutForm', () => ({
  EMPTY_CALLOUT_FORM_VALUES: { contributionDefaults: {} },
  useCrdCalloutForm: () => ({
    values: { contributionDefaults: {} },
    dirty: false,
    validate: () => ({}),
    reset: vi.fn(),
    prefill: vi.fn(),
    setField: vi.fn(),
    setValues: vi.fn(),
  }),
}));

// The Poll/Form side-saves are covered by their own tests.
vi.mock('@/main/crdPages/templates/useCalloutTemplateFramingSave', () => ({
  useCalloutTemplateFramingSave: () => ({ saveFormDefinition: vi.fn(), savePollOptions: vi.fn() }),
}));

vi.mock('@/main/crdPages/templates/CalloutTemplateForm', () => ({
  CalloutTemplateForm: () => null,
}));

vi.mock('@/main/crdPages/whiteboard/CrdWhiteboardView', () => ({
  default: ({
    whiteboardId,
    requireDurableClose,
    backToWhiteboards,
  }: {
    whiteboardId: string;
    requireDurableClose: boolean;
    backToWhiteboards: () => void;
  }) => (
    <div>
      <span data-testid="editable-whiteboard-id">{whiteboardId}</span>
      <span data-testid="durable-close">{String(requireDurableClose)}</span>
      <button type="button" onClick={backToWhiteboards}>
        Close drawing
      </button>
    </div>
  ),
}));

import { useTemplateForms } from '../useTemplateForms';

function Harness() {
  const form = useTemplateForms({ templatesSetId: 'templates-set-1', scopeId: 'catalogue-1' });
  return (
    <>
      <button type="button" onClick={() => form.openCreate('whiteboard')}>
        Open create
      </button>
      <button
        type="button"
        onClick={() =>
          form.onCommonChange({ name: 'Architecture', description: 'Reusable drawing', tags: ['diagram'] })
        }
      >
        Enter valid metadata
      </button>
      <button type="button" onClick={() => form.onCommonChange({ ...form.commonValue, tags: ['updated-diagram'] })}>
        Change tags
      </button>
      <button
        type="button"
        onClick={() =>
          form.openCreatePrefilled({
            type: 'whiteboard',
            name: 'Copied architecture',
            description: 'Source-backed drawing',
            tags: ['copy'],
            sourceWhiteboardId: 'source-whiteboard-1',
          })
        }
      >
        Open source-backed create
      </button>
      <button
        type="button"
        onClick={() =>
          form.openEdit(
            'existing-template-1',
            {
              type: 'whiteboard',
              name: 'Existing architecture',
              description: 'Existing drawing',
              tags: ['existing'],
              sourceWhiteboardId: 'existing-whiteboard-1',
            },
            undefined,
            'existing-tagset-1'
          )
        }
      >
        Open existing
      </button>
      <button type="button" onClick={form.onCancel}>
        Cancel form
      </button>
      <button type="button" onClick={form.onSubmit}>
        Submit form
      </button>
      <span data-testid="form-open">{String(form.open)}</span>
      <span data-testid="form-submitting">{String(form.submitting)}</span>
      {form.perTypeFormSlot}
    </>
  );
}

const openValidWhiteboardCreate = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Open create' }));
  fireEvent.click(screen.getByRole('button', { name: 'Enter valid metadata' }));
};

describe('useTemplateForms native whiteboard templates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const node = { id: 'template-1', body: { id: 'owned-board-1' } };
    harness.createTemplate.mockResolvedValue({ data: { createTemplate: { node } } });
    harness.captureTemplate.mockResolvedValue({ data: { createTemplate: { node, omissions: [] } } });
    harness.updateTemplate.mockResolvedValue({ data: { updateTemplate: { node: { id: 'existing-template-1' } } } });
  });

  it('materializes a single blank drawing and deletes its unfinished template on cancel', async () => {
    render(<Harness />);
    openValidWhiteboardCreate();
    fireEvent.click(screen.getByRole('button', { name: 'form.whiteboard.startDrawing' }));
    await waitFor(() => expect(screen.getByTestId('editable-whiteboard-id')).toHaveTextContent('owned-board-1'));
    expect(harness.createTemplate).toHaveBeenCalledWith({
      variables: {
        scope: 'catalogue-1',
        kind: 'DOCUMENT',
        init: { document: { docType: 'EXCALIDRAW' } },
        about: { displayName: 'Architecture', description: 'Reusable drawing' },
      },
    });
    expect(screen.getByTestId('durable-close')).toHaveTextContent('true');
    fireEvent.click(screen.getByRole('button', { name: 'Close drawing' }));
    fireEvent.click(screen.getByRole('button', { name: 'form.whiteboard.editDrawing' }));
    expect(screen.getByTestId('editable-whiteboard-id')).toHaveTextContent('owned-board-1');
    expect(harness.createTemplate).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel form' }));
    await waitFor(() => expect(screen.getByTestId('form-open')).toHaveTextContent('false'));
    expect(harness.deleteTemplate).toHaveBeenCalledWith({ variables: { id: 'template-1' } });
  });

  it('stays busy until cancelling a started drawing has deleted its template', async () => {
    let deleted!: () => void;
    harness.deleteTemplate.mockReturnValueOnce(new Promise(resolve => (deleted = () => resolve({}))));
    render(<Harness />);
    openValidWhiteboardCreate();
    fireEvent.click(screen.getByRole('button', { name: 'form.whiteboard.startDrawing' }));
    await waitFor(() => expect(screen.getByTestId('editable-whiteboard-id')).toHaveTextContent('owned-board-1'));
    fireEvent.click(screen.getByRole('button', { name: 'Close drawing' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel form' }));
    await waitFor(() => expect(harness.deleteTemplate).toHaveBeenCalledOnce());
    expect(screen.getByTestId('form-submitting')).toHaveTextContent('true');
    expect(screen.getByTestId('form-open')).toHaveTextContent('true');
    deleted();
    await waitFor(() => expect(screen.getByTestId('form-open')).toHaveTextContent('false'));
    expect(screen.getByTestId('form-submitting')).toHaveTextContent('false');
  });

  it('opens the copied body for a source-backed drawing and saves metadata on the same template', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open source-backed create' }));
    fireEvent.click(screen.getByRole('button', { name: 'form.whiteboard.startDrawing' }));
    await waitFor(() => expect(screen.getByTestId('editable-whiteboard-id')).toHaveTextContent('owned-board-1'));
    fireEvent.click(screen.getByRole('button', { name: 'Submit form' }));
    await waitFor(() => expect(screen.getByTestId('form-open')).toHaveTextContent('false'));
    expect(harness.captureTemplate).toHaveBeenCalledOnce();
    expect(harness.captureTemplate.mock.lastCall?.[0].variables.source).toBe('source-whiteboard-1');
    expect(harness.updateTemplate.mock.lastCall?.[0].variables.id).toBe('template-1');
    expect(harness.createTemplate).not.toHaveBeenCalled();
    expect(harness.deleteTemplate).not.toHaveBeenCalled();
  });

  it('writes existing template metadata separately from its live document', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open existing' }));
    fireEvent.click(screen.getByRole('button', { name: 'form.whiteboard.editDrawing' }));
    expect(screen.getByTestId('editable-whiteboard-id')).toHaveTextContent('existing-whiteboard-1');
    fireEvent.click(screen.getByRole('button', { name: 'Change tags' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit form' }));
    await waitFor(() => expect(screen.getByTestId('form-open')).toHaveTextContent('false'));
    expect(harness.updateTemplate).toHaveBeenCalledWith({
      variables: {
        id: 'existing-template-1',
        about: { displayName: 'Existing architecture', description: 'Existing drawing' },
        tags: ['updated-diagram'],
        init: undefined,
      },
    });
    expect(harness.createTemplate).not.toHaveBeenCalled();
  });
});
