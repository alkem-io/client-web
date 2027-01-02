/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  updateCalloutTemplate: vi.fn(),
  updateTemplate: vi.fn(),
  addPollOption: vi.fn(),
  updatePollOptions: vi.fn(),
  notify: vi.fn(),
  handleError: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({
    query: vi.fn(async () => ({ data: { node: null } })),
    cache: { evict: vi.fn(), gc: vi.fn() },
  }),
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
  usePollAddOptionMutation: () => [harness.addPollOption, {}],
  usePollUpdateOptionsMutation: () => [harness.updatePollOptions, {}],
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useCreateTemplateFromSpaceMutation: () => [vi.fn()],
  useCreateTemplateMutation: () => [vi.fn()],
  useDeleteTemplateMutation: () => [vi.fn()],
  useSpaceTemplateContentLazyQuery: () => [vi.fn()],
  useUpdateCalloutTemplateMutation: () => [harness.updateCalloutTemplate],
  useUpdateTemplateFromSpaceMutation: () => [vi.fn()],
  useUpdateTemplateMutation: () => [harness.updateTemplate],
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => harness.notify }));
// The native client has no global error link: the save reports through the Apollo handler (#10654's one message).
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/hooks/useApolloErrorHandler')>()),
  useApolloErrorHandler: () => harness.handleError,
}));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));

vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: vi.fn() }),
}));

// The editor stand-in edits the options as an admin would: renames "A", drops "B", appends "D" first.
vi.mock('@/main/crdPages/templates/CalloutTemplateForm', () => ({
  CalloutTemplateForm: ({ form }: { form: { setField: (k: string, v: unknown) => void } }) => (
    <button
      type="button"
      onClick={() => form.setField('pollOptions', [{ text: 'D' }, { id: 'o-a', text: 'A2' }, { id: 'o-c', text: 'C' }])}
    >
      Edit options
    </button>
  ),
}));

import { EMPTY_CALLOUT_FORM_VALUES } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import { useTemplateForms } from '../useTemplateForms';

function Harness({ withReferences = false }: { withReferences?: boolean }) {
  const forms = useTemplateForms({ templatesSetId: 'templates-set-1', scopeId: 'catalogue-1' });
  return (
    <>
      <button
        type="button"
        onClick={() =>
          forms.openEditCallout(
            'template-1',
            'callout-1',
            { name: 'Vote', description: 'Vote template', tags: [] },
            {
              ...EMPTY_CALLOUT_FORM_VALUES,
              title: 'Vote',
              framingChip: 'poll',
              pollQuestion: 'Pick one',
              pollOptions: [
                { id: 'o-a', text: 'A' },
                { id: 'o-b', text: 'B' },
                { id: 'o-c', text: 'C' },
              ],
              referenceRows: withReferences ? [{ name: 'Docs', uri: 'https://docs.example', description: '' }] : [],
              editMeta: {
                framingProfileId: 'profile-1',
                originalReferenceIds: withReferences ? ['ref-old'] : [],
                pollId: 'poll-1',
              },
            }
          )
        }
      >
        Open poll template
      </button>
      <span data-testid="dialog-open">{String(forms.open)}</span>
      {forms.perTypeFormSlot}
      <button type="button" onClick={forms.onSubmit}>
        Save
      </button>
    </>
  );
}

describe('useTemplateForms — editing a Poll template', () => {
  beforeEach(() => {
    for (const fn of Object.values(harness)) fn.mockReset();
    harness.updateTemplate.mockResolvedValue({ data: { updateTemplate: { id: 'template-1' } } });
    harness.updateCalloutTemplate.mockResolvedValue({ data: { updateCallout: { framing: {} } } });
    harness.addPollOption.mockResolvedValue({
      data: {
        addPollOption: {
          content: {
            options: [
              { id: 'o-a', value: 'A' },
              { id: 'o-b', value: 'B' },
              { id: 'o-c', value: 'C' },
              { id: 'o-d', value: 'D' },
            ],
          },
        },
      },
    });
    harness.updatePollOptions.mockResolvedValue({});
  });

  it('saves template metadata and the changed poll definition', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open poll template' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit options' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(harness.updateCalloutTemplate).toHaveBeenCalledWith({
        variables: expect.objectContaining({
          content: {
            templateBody: {
              poll: expect.objectContaining({
                values: [
                  expect.objectContaining({ value: 'D' }),
                  expect.objectContaining({ value: 'A2' }),
                  expect.objectContaining({ value: 'C' }),
                ],
              }),
            },
          },
        }),
      })
    );
    expect(harness.notify).not.toHaveBeenCalled();
    expect(harness.updateTemplate).toHaveBeenCalledOnce();
    expect(harness.addPollOption).not.toHaveBeenCalled();
    expect(harness.updatePollOptions).not.toHaveBeenCalled();
  });

  it('does not warn when the user leaves the poll options unchanged', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open poll template' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByTestId('dialog-open')).toHaveTextContent('false'));
    expect(harness.updateTemplate).toHaveBeenCalledOnce();
    expect(harness.notify).not.toHaveBeenCalled();
  });
});
