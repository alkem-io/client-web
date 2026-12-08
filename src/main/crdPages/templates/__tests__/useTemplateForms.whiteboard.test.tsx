/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  createTemplate: vi.fn(),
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
  useNativeUpdateManagedTemplateMutation: () => [harness.updateTemplate],
  useSettingsSaveAsResolveSourceLazyQuery: () => [vi.fn(), {}],
  useSettingsCaptureTemplateMutation: () => [vi.fn()],
  useSettingsUpdateSpaceTemplateMutation: () => [vi.fn()],
  useSettingsUpdateTemplatePostMutation: () => [vi.fn()],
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

vi.mock('@/main/crdPages/templates/WhiteboardTemplateFormConnector', () => ({
  WhiteboardTemplateFormConnector: ({
    editableWhiteboardId,
    onMaterialize,
    disabled,
  }: {
    editableWhiteboardId?: string;
    onMaterialize?: () => Promise<boolean>;
    disabled?: boolean;
  }) => (
    <div>
      <span data-testid="editable-whiteboard-id">{editableWhiteboardId}</span>
      <button type="button" disabled={disabled || !onMaterialize} onClick={() => void onMaterialize?.()}>
        Materialize drawing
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
    harness.updateTemplate.mockResolvedValue({ data: { updateTemplate: { node: { id: 'existing-template-1' } } } });
  });

  it('shows that starting a new whiteboard template is unavailable', async () => {
    render(<Harness />);
    openValidWhiteboardCreate();
    fireEvent.click(screen.getByRole('button', { name: 'Materialize drawing' }));
    await waitFor(() =>
      expect(harness.notify).toHaveBeenCalledWith('apollo.errors.userMessages.operations.notAvailableYet', 'error')
    );
    expect(harness.createTemplate).not.toHaveBeenCalled();
    expect(screen.getByTestId('form-open')).toHaveTextContent('true');
  });

  it('reports the unavailable source-backed create without altering the source', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open source-backed create' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit form' }));
    await waitFor(() =>
      expect(harness.notify).toHaveBeenCalledWith('apollo.errors.userMessages.operations.notAvailableYet', 'error')
    );
    expect(harness.createTemplate).not.toHaveBeenCalled();
    expect(harness.deleteTemplate).not.toHaveBeenCalled();
  });

  it('writes existing template metadata separately from its live document', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open existing' }));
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
