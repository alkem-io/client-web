/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  createTemplate: vi.fn(),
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
  useNativeDeleteManagedTemplateMutation: () => [vi.fn()],
  useNativeCreateManagedTemplateMutation: () => [harness.createTemplate],
  useNativeUpdateManagedTemplateMutation: () => [vi.fn()],
  useSettingsSaveAsResolveSourceLazyQuery: () => [vi.fn(), {}],
  useSettingsCaptureTemplateMutation: () => [vi.fn()],
  useSettingsUpdateSpaceTemplateMutation: () => [vi.fn()],
  useSettingsUpdateTemplatePostMutation: () => [vi.fn()],
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useCreateReferenceOnProfileMutation: () => [vi.fn()],
  useCreateTemplateFromSpaceMutation: () => [vi.fn()],
  useCreateTemplateMutation: () => [harness.createTemplate],
  useDeleteTemplateMutation: () => [vi.fn()],
  useDeleteReferenceMutation: () => [vi.fn()],
  useSpaceTemplateContentLazyQuery: () => [vi.fn()],
  useUpdateCalloutTemplateMutation: () => [vi.fn()],
  useUpdateCommunityGuidelinesMutation: () => [vi.fn()],
  useUpdateTemplateFromSpaceMutation: () => [vi.fn()],
  useUpdateTemplateMutation: () => [vi.fn()],
  useUrlResolverLazyQuery: () => [vi.fn()],
}));

vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: vi.fn() }),
}));

// The Poll/Form side-saves are covered by their own tests.
vi.mock('@/main/crdPages/templates/useCalloutTemplateFramingSave', () => ({
  useCalloutTemplateFramingSave: () => ({ saveFormDefinition: vi.fn(), savePollOptions: vi.fn() }),
}));

vi.mock('@/main/crdPages/templates/CalloutTemplateForm', () => ({
  CalloutTemplateForm: () => null,
}));

import type { CalloutFormValues } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import { useTemplateForms } from '../useTemplateForms';

const stagedFile = new File([new Uint8Array(4)], 'plan.docx', {
  type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
});

function Harness({ body }: { body: Partial<CalloutFormValues> }) {
  const forms = useTemplateForms({ templatesSetId: 'templates-set-1', scopeId: 'catalogue-1' });
  return (
    <>
      <button
        type="button"
        onClick={() =>
          forms.openCreateCallout({
            common: { name: 'Doc template', description: 'A reusable document' },
            body: { title: 'Doc template', ...body },
          })
        }
      >
        Open create
      </button>
      <button type="button" onClick={forms.onSubmit}>
        Submit
      </button>
    </>
  );
}

describe('useTemplateForms — Collabora on a new template', () => {
  beforeEach(() => vi.clearAllMocks());

  it('explains that creating the template with a staged document is unavailable', async () => {
    render(<Harness body={{ framingChip: 'document', collaboraUploadFile: stagedFile }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open create' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() =>
      expect(harness.notify).toHaveBeenCalledWith('apollo.errors.userMessages.operations.notAvailableYet', 'error')
    );
    expect(harness.createTemplate).not.toHaveBeenCalled();
  });
});
