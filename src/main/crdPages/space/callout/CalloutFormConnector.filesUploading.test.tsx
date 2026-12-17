import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { CalloutContributionType, CalloutFramingType } from '@/core/apollo/generated/graphql-schema';
import type { PollOptionValue } from '@/crd/forms/callout/PollOptionsEditor';
import type { CalloutFormValues } from '../hooks/useCrdCalloutForm';

type CapturedModalProps = {
  blockedReason?: string;
  onOpenChange: (open: boolean) => void;
  title: { onChange: (value: string) => void };
  onSubmit: () => void;
  onSaveDraft?: () => void;
  moreOptionsSlot?: ReactNode;
  framingZoneSlot?: ReactNode;
  responsesZoneSlot?: ReactNode;
};

const harness = vi.hoisted(() => ({
  uploading: true,
  modal: undefined as CapturedModalProps | undefined,
  handleCreateCallout: vi.fn(),
  updatePost: vi.fn(),
  readOptions: vi.fn(),
  updateOptions: vi.fn(),
  renderSlots: false,
  onFileUpload: vi.fn(),
  onTemplateSelected: undefined as ((values: Partial<CalloutFormValues>) => void) | undefined,
}));

const editedCallout = {
  lookup: {
    callout: {
      id: 'callout-1',
      framing: {
        type: CalloutFramingType.None,
        profile: { id: 'profile-1', displayName: 'Existing post', description: '', tagsets: [], references: [] },
      },
      settings: {
        framing: { commentsEnabled: false },
        contribution: {
          enabled: true,
          allowedTypes: [CalloutContributionType.Post],
          canAddContributions: [],
          commentsEnabled: false,
        },
      },
      contributionDefaults: { defaultDisplayName: null, postDescription: null, whiteboardContentAvailable: false },
    },
  },
};

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: { options?: number; votes?: number }) =>
      values?.votes === undefined ? key : `${key} ${values.options} ${values.votes}`,
  }),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useCalloutFormSummaryQuery: () => ({ data: undefined, refetch: vi.fn() }),
  // the callout edit saves through the callout post's native writes
  useSettingsUpdateTemplatePostMutation: () => [harness.updatePost, { loading: false }],
  useSpaceSettingsUpsertLinkMutation: () => [vi.fn(async () => ({ data: {} }))],
  useSpaceSettingsDeleteLinkMutation: () => [vi.fn(async () => ({ data: {} }))],
  useCalloutSetReferencesMutation: () => [vi.fn(async () => ({ data: {} }))],
  // the poll is the callout's post: its close/reopen is the native setPollStatus
  useCalloutSetPollStatusMutation: () => [vi.fn()],
}));
vi.mock('@/main/crdPages/templates/loadCalloutTemplateFormValues', () => ({
  useLoadCalloutTemplateFormValues: () => async () => null,
}));

vi.mock('@/domain/space/context/useSpace', () => ({
  useSpace: () => ({
    space: { about: { membership: { roleSetID: 'role-set-1' } } },
    entitlements: [],
    permissions: { canUpdate: true },
    loading: false,
  }),
}));

vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => ({ spaceId: 'space-1' }) }));

vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({
  StorageConfigContextProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useStorageConfigContext: () => ({ storageBucketId: 'bucket-1' }),
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

vi.mock('@/main/crdPages/markdown/useMarkdownEditorIntegration', () => ({
  useMarkdownEditorIntegration: () => ({ onImageUpload: vi.fn(), iframeAllowedUrls: [], onError: vi.fn() }),
}));

vi.mock('@/main/crdPages/utils/useReferenceFileUpload', () => ({
  useReferenceFileUpload: () => ({
    onFileUpload: harness.onFileUpload,
    accept: '',
    canUpload: true,
    uploading: harness.uploading,
  }),
}));

vi.mock('@/domain/collaboration/calloutsSet/useCalloutCreation/useCalloutCreation', () => ({
  useCalloutCreation: () => ({ handleCreateCallout: harness.handleCreateCallout, loading: false }),
}));

vi.mock('@/domain/collaboration/whiteboard/WhiteboardDraft/useWhiteboardDraft', () => ({
  useWhiteboardDraft: () => ({
    loading: false,
    discard: vi.fn().mockResolvedValue(true),
    consumed: vi.fn(),
    handle: undefined,
  }),
}));

vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: vi.fn(), uploading: false }),
}));

vi.mock('@/domain/collaboration/poll/hooks/usePollOptionManagement', () => ({
  usePollOptionManagement: () => ({ readOptions: harness.readOptions, updateOptions: harness.updateOptions }),
}));

vi.mock('@/domain/collaboration/calloutContributions/collaboraDocument/useRenameCollaboraDocument', () => ({
  useRenameCollaboraDocument: () => ({ editing: false, save: vi.fn() }),
}));

vi.mock('./useAccountSpaceCandidates', () => ({
  useAccountSpaceCandidates: () => ({ candidates: [], loading: false, error: undefined, refetch: vi.fn() }),
}));

vi.mock('./useSelectionCandidates', async importOriginal => {
  const actual = await importOriginal<typeof import('./useSelectionCandidates')>();
  return {
    ...actual,
    useSelectionCandidates: () => ({ candidates: [], loading: false, resolveChips: () => [], refetch: vi.fn() }),
  };
});

vi.mock('../hooks/useCrdSpaceContributors', () => ({
  useCrdSpaceContributors: () => ({ defaultType: undefined, getCards: () => [] }),
}));

vi.mock('@/crd/forms/callout/AddPostModal', () => ({
  AddPostModal: (props: CapturedModalProps) => {
    harness.modal = props;
    return harness.renderSlots ? (
      <>
        <section aria-label="responses">{props.responsesZoneSlot}</section>
        <section aria-label="more-options">{props.moreOptionsSlot}</section>
        {props.framingZoneSlot}
      </>
    ) : null;
  },
}));
vi.mock('./FramingEditorConnector', () => ({
  FramingEditorConnector: ({ onPollOptionsChange }: { onPollOptionsChange: (options: PollOptionValue[]) => void }) => (
    <button
      type="button"
      onClick={() =>
        onPollOptionsChange([
          { id: 'keep1', text: 'First' },
          { id: 'keep2', text: 'Second' },
        ])
      }
    >
      Remove poll options
    </button>
  ),
}));
vi.mock('./ResponseDefaultsConnector', () => ({ ResponseDefaultsConnector: () => null }));
vi.mock('./TemplateImportConnector', () => ({
  TemplateImportConnector: (props: { onTemplateSelected: (values: Partial<CalloutFormValues>) => void }) => {
    harness.onTemplateSelected = props.onTemplateSelected;
    return null;
  },
}));

const { CalloutFormConnector } = await import('./CalloutFormConnector');

const renderCreate = async () => {
  render(<CalloutFormConnector open={true} onOpenChange={vi.fn()} mode="create" calloutsSetId="set-1" />);
  await act(async () => harness.modal?.title.onChange('A valid title'));
};

const renderEdit = async (callout: unknown = editedCallout.lookup.callout) => {
  const onOpenChange = vi.fn();
  render(
    <CalloutFormConnector
      open={true}
      onOpenChange={onOpenChange}
      mode="edit"
      calloutId="callout-1"
      calloutsSetId="set-1"
      editCallout={callout as never}
    />
  );
  await waitFor(() => expect(harness.modal).toBeDefined());
  // an edit, so the save has something to write
  await act(async () => harness.modal?.title.onChange('A renamed post'));
  return onOpenChange;
};

describe('CalloutFormConnector — no save while reference files upload', () => {
  beforeEach(() => {
    harness.uploading = true;
    harness.modal = undefined;
    harness.handleCreateCallout.mockReset();
    harness.renderSlots = false;
    harness.onFileUpload = vi.fn();
    harness.onTemplateSelected = undefined;
    harness.updatePost = vi.fn().mockResolvedValue({ data: {} });
  });

  test('blocks the footer with the files-uploading reason', async () => {
    await renderCreate();
    expect(harness.modal?.blockedReason).toBe('filesUploading');
  });

  test('Publish creates nothing while files upload', async () => {
    await renderCreate();
    await act(async () => harness.modal?.onSubmit());
    expect(harness.handleCreateCallout).not.toHaveBeenCalled();
  });

  test('Save draft creates nothing while files upload', async () => {
    await renderCreate();
    await act(async () => harness.modal?.onSaveDraft?.());
    expect(harness.handleCreateCallout).not.toHaveBeenCalled();
  });

  test('Save updates nothing while files upload', async () => {
    await renderEdit();
    await act(async () => harness.modal?.onSubmit());
    expect(harness.updatePost).not.toHaveBeenCalled();
  });

  test('once uploads settle, Publish creates and Save updates', async () => {
    harness.uploading = false;
    await renderCreate();
    expect(harness.modal?.blockedReason).toBeUndefined();
    await act(async () => harness.modal?.onSubmit());
    expect(harness.handleCreateCallout).toHaveBeenCalled();

    harness.modal = undefined;
    await renderEdit();
    await act(async () => harness.modal?.onSubmit());
    await waitFor(() => expect(harness.updatePost).toHaveBeenCalled());
  });
});

describe('CalloutFormConnector — replacing the content from a template', () => {
  const finishUploads: ((url: string) => void)[] = [];

  const pickTwoFiles = (region: HTMLElement) => {
    const fileInput = region.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File(['x'], 'alpha.pdf'), new File(['y'], 'beta.pdf')] } });
    expect(harness.onFileUpload).toHaveBeenCalledTimes(2);
  };

  const finishAll = () =>
    act(async () => {
      for (const finish of finishUploads) finish('https://cdn/file');
    });

  beforeEach(async () => {
    finishUploads.length = 0;
    harness.renderSlots = true;
    harness.uploading = false;
    harness.onFileUpload = vi.fn(
      () =>
        new Promise<string>(resolve => {
          finishUploads.push(resolve);
        })
    );
    await renderCreate();
  });

  test('an upload still running for the replaced references does not land in the template content', async () => {
    const references = screen.getByRole('region', { name: 'more-options' });
    fireEvent.click(within(references).getByRole('button', { name: 'references.addRow' }));
    pickTwoFiles(references);

    await act(async () => harness.onTemplateSelected?.({ title: 'From template', referenceRows: [] }));
    await finishAll();

    expect(within(references).getByText('references.empty')).toBeInTheDocument();
    expect(within(references).queryByLabelText('references.uriLabel')).not.toBeInTheDocument();
  });

  test('an upload still running for the replaced pre-populated links does not land in the template content', async () => {
    const emptyLink = { title: '', url: '', description: '' };
    await act(async () => harness.onTemplateSelected?.({ responseTypes: ['link'], prePopulateLinkRows: [emptyLink] }));
    const responses = screen.getByRole('region', { name: 'responses' });
    pickTwoFiles(responses);

    await act(async () => harness.onTemplateSelected?.({ responseTypes: ['link'], prePopulateLinkRows: [] }));
    await finishAll();

    expect(within(responses).getByText('contributionSettings.prePopulate.empty')).toBeInTheDocument();
    expect(within(responses).queryByLabelText('contributionSettings.prePopulate.urlLabel')).not.toBeInTheDocument();
  });

  test('an upload settling after Discard, while the closing form is still mounted, leaves the form empty', async () => {
    const references = screen.getByRole('region', { name: 'more-options' });
    fireEvent.click(within(references).getByRole('button', { name: 'references.addRow' }));
    const fileInput = references.querySelector('input[type="file"]') as HTMLInputElement;
    const files = ['a', 'b', 'c', 'd', 'e'].map(name => new File(['x'], `${name}.pdf`));
    fireEvent.change(fileInput, { target: { files } });
    expect(harness.onFileUpload).toHaveBeenCalledTimes(3);

    await act(async () => harness.modal?.onOpenChange(false));
    fireEvent.click(screen.getByRole('button', { name: 'dialogs.discardChanges.confirm' }));
    await waitFor(() => expect(within(references).getByText('references.empty')).toBeInTheDocument());
    await finishAll();

    expect(within(references).getByText('references.empty')).toBeInTheDocument();
    expect(within(references).queryByLabelText('references.uriLabel')).not.toBeInTheDocument();
    expect(harness.onFileUpload).toHaveBeenCalledTimes(3);
  });
});

test('saving a poll confirms deliberate vote removal and preserves options added since opening', async () => {
  harness.uploading = false;
  harness.renderSlots = true;
  harness.updatePost.mockClear();
  harness.updateOptions.mockClear();
  const post = editedCallout.lookup.callout;
  const poll = {
    id: 'poll',
    title: 'What should we choose?',
    settings: { maxResponses: 1 },
    options: [
      { id: 'keep1', text: 'First', sortOrder: 0, voteCount: 0 },
      { id: 'keep2', text: 'Second', sortOrder: 1, voteCount: 1 },
      { id: 'drop1', text: 'Third', sortOrder: 2, voteCount: 2 },
      { id: 'drop2', text: 'Fourth', sortOrder: 3, voteCount: 3 },
    ],
  };
  const onOpenChange = await renderEdit({ ...post, framing: { ...post.framing, type: CalloutFramingType.Poll, poll } });
  const originalOptions = poll.options.map(({ id, text, voteCount }) => ({ id, value: text, votes: voteCount }));
  harness.readOptions.mockImplementation(async () =>
    harness.updatePost.mock.calls.length
      ? [...originalOptions, { id: 'later', value: 'Added while open', votes: 4 }]
      : originalOptions
  );
  fireEvent.click(screen.getByRole('button', { name: 'Remove poll options' }));
  const pendingRead = Promise.withResolvers<typeof originalOptions>();
  harness.readOptions.mockReturnValueOnce(pendingRead.promise);
  act(() => {
    void harness.modal?.onSubmit();
  });
  expect(harness.readOptions).toHaveBeenCalledOnce();
  await act(async () => harness.modal?.onOpenChange(false));
  expect(onOpenChange).not.toHaveBeenCalled();
  await act(async () => pendingRead.resolve(originalOptions));
  expect(await screen.findByRole('alertdialog')).toHaveTextContent('pollForm.removalDescription 2 5');
  expect(harness.updatePost).not.toHaveBeenCalled();
  expect(harness.updateOptions).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'dialogs.cancel' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(harness.updateOptions).not.toHaveBeenCalled();

  await act(async () => harness.modal?.onSubmit());
  await act(async () => screen.getByRole('button', { name: 'forms.save' }).click());
  expect(harness.updateOptions).toHaveBeenCalledExactlyOnceWith([
    { id: 'keep1', value: 'First' },
    { id: 'keep2', value: 'Second' },
    { id: 'later', value: 'Added while open' },
  ]);
});
