/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  updateCalloutTemplate: vi.fn(),
  updateTemplate: vi.fn(),
  uploadMediaGalleryVisuals: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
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
  useNativeCreateManagedTemplateMutation: () => [vi.fn()],
  useNativeUpdateManagedTemplateMutation: () => [harness.updateTemplate],
  useSettingsSaveAsResolveSourceLazyQuery: () => [vi.fn(), {}],
  useSettingsCaptureTemplateMutation: () => [vi.fn()],
  useSettingsUpdateSpaceTemplateMutation: () => [vi.fn()],
  useSettingsUpdateTemplatePostMutation: () => [harness.updateCalloutTemplate],
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useCreateReferenceOnProfileMutation: () => [vi.fn()],
  useCreateTemplateFromSpaceMutation: () => [vi.fn()],
  useCreateTemplateMutation: () => [vi.fn()],
  useDeleteTemplateMutation: () => [vi.fn()],
  useDeleteReferenceMutation: () => [vi.fn()],
  useSpaceTemplateContentLazyQuery: () => [vi.fn()],
  useUpdateCalloutTemplateMutation: () => [harness.updateCalloutTemplate],
  useUpdateCommunityGuidelinesMutation: () => [vi.fn()],
  useUpdateTemplateFromSpaceMutation: () => [vi.fn()],
  useUpdateTemplateMutation: () => [harness.updateTemplate],
  useUrlResolverLazyQuery: () => [vi.fn()],
}));

vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: harness.uploadMediaGalleryVisuals }),
}));

// The Poll/Form side-saves are covered by their own tests.
vi.mock('@/main/crdPages/templates/useCalloutTemplateFramingSave', () => ({
  useCalloutTemplateFramingSave: () => ({ saveFormDefinition: vi.fn(), savePollOptions: vi.fn() }),
}));

vi.mock('@/main/crdPages/templates/CalloutTemplateForm', () => ({
  CalloutTemplateForm: () => null,
}));

import { VisualType } from '@/core/apollo/generated/graphql-schema';
import { EMPTY_CALLOUT_FORM_VALUES } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import { useTemplateForms } from '../useTemplateForms';

const existingVisual = {
  id: 'visual-1',
  uri: 'https://example.com/one.png',
  name: 'One',
  altText: 'One',
  visualType: VisualType.Card,
  sortOrder: 0,
};

function Harness() {
  const forms = useTemplateForms({ templatesSetId: 'templates-set-1', scopeId: 'catalogue-1' });
  return (
    <>
      <button
        type="button"
        onClick={() =>
          forms.openEditCallout(
            'template-1',
            'callout-1',
            { name: 'Gallery', description: 'Gallery template', tags: [] },
            {
              ...EMPTY_CALLOUT_FORM_VALUES,
              title: 'Gallery',
              description: 'Gallery template',
              framingChip: 'image',
              mediaGalleryVisuals: [existingVisual],
              editMeta: {
                framingProfileId: 'profile-1',
                originalReferenceIds: [],
                mediaGalleryId: 'gallery-1',
                originalMediaGalleryVisualIds: ['visual-1', 'visual-removed'],
                originalMediaGallerySortOrders: { 'visual-1': 1, 'visual-removed': 0 },
              },
            }
          )
        }
      >
        Open gallery edit
      </button>
      <button
        type="button"
        onClick={() =>
          forms.openEditCallout(
            'template-1',
            'callout-1',
            { name: 'Gallery', description: 'Gallery template', tags: [] },
            {
              ...EMPTY_CALLOUT_FORM_VALUES,
              title: 'Gallery',
              description: 'Gallery template',
              framingChip: 'image',
              mediaGalleryVisuals: [],
              editMeta: {
                framingProfileId: 'profile-1',
                originalReferenceIds: [],
                mediaGalleryId: 'gallery-1',
                originalMediaGalleryVisualIds: ['visual-1', 'visual-removed'],
                originalMediaGallerySortOrders: { 'visual-1': 1, 'visual-removed': 0 },
              },
            }
          )
        }
      >
        Open empty gallery edit
      </button>
      <button type="button" onClick={forms.onSubmit}>
        Save gallery edit
      </button>
    </>
  );
}

describe('useTemplateForms media-gallery editing', () => {
  beforeEach(() => {
    harness.updateCalloutTemplate.mockReset();
    harness.updateTemplate.mockReset();
    harness.uploadMediaGalleryVisuals.mockReset();
    harness.updateTemplate.mockResolvedValue({ data: { updateTemplate: { id: 'template-1' } } });
    harness.updateCalloutTemplate.mockResolvedValue({
      data: { updateCallout: { framing: { whiteboard: undefined } } },
    });
    harness.uploadMediaGalleryVisuals.mockResolvedValue(undefined);
  });

  it('saves template metadata without replaying uploads for the existing gallery', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open gallery edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save gallery edit' }));
    await waitFor(() => expect(harness.updateTemplate).toHaveBeenCalledOnce());
    expect(harness.updateCalloutTemplate).not.toHaveBeenCalled();
    expect(harness.uploadMediaGalleryVisuals).not.toHaveBeenCalled();
  });

  it('leaves an existing empty gallery unchanged on metadata save', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open empty gallery edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save gallery edit' }));
    await waitFor(() => expect(harness.updateTemplate).toHaveBeenCalledOnce());
    expect(harness.uploadMediaGalleryVisuals).not.toHaveBeenCalled();
  });
});
