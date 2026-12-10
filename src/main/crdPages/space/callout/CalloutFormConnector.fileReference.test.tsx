/**
 * The callout edit save keeps an uploaded file reference's own address
 * (`/api/files/<id>`): it is never given an `https://` scheme, which would
 * turn it into a URL on host `api`.
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { CalloutContributionType, CalloutFramingType } from '@/core/apollo/generated/graphql-schema';

const mocks = vi.hoisted(() => ({
  updatePost: vi.fn(),
  upsertLink: vi.fn(),
  deleteLink: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params && 'count' in params ? `${key}:${params.count}` : key,
  }),
}));

vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({
  MarkdownEditor: ({ value, onChange }: { value: string; onChange: (next: string) => void }) => (
    <textarea aria-label="description-editor" value={value} onChange={e => onChange(e.target.value)} />
  ),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useCalloutFormSummaryQuery: () => ({ data: undefined, refetch: vi.fn() }),
  // the callout edit saves through the callout post's native writes
  useSettingsUpdateTemplatePostMutation: () => [mocks.updatePost, { loading: false }],
  useSpaceSettingsUpsertLinkMutation: () => [mocks.upsertLink],
  useSpaceSettingsDeleteLinkMutation: () => [mocks.deleteLink],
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

vi.mock('@/domain/space/hooks/useSubSpace', () => ({
  useSubSpace: () => ({
    subspace: { id: '' },
    permissions: { canUpdate: true },
  }),
}));

vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({
  default: () => ({ spaceId: 'space-1' }),
}));

vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({
  StorageConfigContextProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useStorageConfigContext: () => ({ storageBucketId: 'bucket-1' }),
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

vi.mock('@/main/crdPages/markdown/useMarkdownEditorIntegration', () => ({
  useMarkdownEditorIntegration: () => ({
    onImageUpload: vi.fn(),
    iframeAllowedUrls: [],
    onError: vi.fn(),
  }),
}));

vi.mock('@/main/crdPages/utils/useReferenceFileUpload', () => ({
  useReferenceFileUpload: () => ({ onUpload: vi.fn(), uploading: false }),
}));

vi.mock('@/domain/collaboration/calloutsSet/useCalloutCreation/useCalloutCreation', () => ({
  useCalloutCreation: () => ({ handleCreateCallout: vi.fn(), loading: false }),
}));

vi.mock('@/domain/collaboration/whiteboard/WhiteboardDraft/useWhiteboardDraft', () => ({
  useWhiteboardDraft: () => ({ loading: false, discard: vi.fn(), consumed: vi.fn(), handle: undefined }),
}));

vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: vi.fn(), uploading: false }),
}));

vi.mock('@/domain/collaboration/poll/hooks/usePollOptionManagement', () => ({
  usePollOptionManagement: () => ({}),
}));

vi.mock('@/domain/collaboration/calloutContributions/collaboraDocument/useRenameCollaboraDocument', () => ({
  useRenameCollaboraDocument: () => ({ rename: vi.fn() }),
}));

vi.mock('./useAccountSpaceCandidates', () => ({
  useAccountSpaceCandidates: () => ({ candidates: [], loading: false, error: undefined, refetch: vi.fn() }),
}));

vi.mock('./useSelectionCandidates', async importOriginal => {
  const actual = await importOriginal<typeof import('./useSelectionCandidates')>();
  return {
    ...actual,
    useSelectionCandidates: () => ({
      candidates: [],
      loading: false,
      resolveChips: () => [],
      refetch: vi.fn(),
    }),
  };
});

vi.mock('../hooks/useCrdSpaceContributors', () => ({
  useCrdSpaceContributors: () => ({ defaultType: undefined, getCards: () => [] }),
}));

vi.mock('./FramingEditorConnector', () => ({ FramingEditorConnector: () => null }));
vi.mock('./ResponseDefaultsConnector', () => ({ ResponseDefaultsConnector: () => null }));
vi.mock('./TemplateImportConnector', () => ({ TemplateImportConnector: () => null }));

const { CalloutFormConnector } = await import('./CalloutFormConnector');

const FILE_URI = '/api/files/0f8fad5b-d9cb-469f-a165-70867728950e';

const editCallout = {
  id: 'callout-1',
  framing: {
    type: CalloutFramingType.None,
    profile: {
      id: 'profile-1',
      displayName: 'A callout',
      description: '',
      tagsets: [],
      references: [{ id: 'ref-1', name: 'Old file', uri: FILE_URI, description: '' }],
    },
  },
  settings: {
    framing: { commentsEnabled: false },
    contribution: {
      enabled: false,
      allowedTypes: [CalloutContributionType.Post],
      canAddContributions: [],
      commentsEnabled: false,
    },
  },
  contributionDefaults: { defaultDisplayName: '', postDescription: null, whiteboardContentAvailable: false },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.updatePost.mockResolvedValue({ data: {} });
  mocks.upsertLink.mockResolvedValue({ data: {} });
  mocks.deleteLink.mockResolvedValue({ data: {} });
});

describe('CalloutFormConnector — edit save of a file reference', () => {
  test('an edited file reference is saved with its file address, not an https:// one', async () => {
    render(
      <CalloutFormConnector
        open={true}
        onOpenChange={vi.fn()}
        mode="edit"
        calloutId="callout-1"
        calloutsSetId="set-1"
        editCallout={editCallout as never}
      />
    );
    await waitFor(() => expect(screen.getByLabelText('forms.titleLabel')).toHaveValue('A callout'));
    fireEvent.click(screen.getByRole('button', { name: 'forms.moreOptions' }));
    expect(screen.getByLabelText('references.nameLabel')).toHaveValue('Old file');

    fireEvent.change(screen.getByLabelText('references.nameLabel'), { target: { value: 'Renamed file' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /forms\.save/i }));
    });

    await waitFor(() => expect(mocks.upsertLink).toHaveBeenCalledTimes(1));
    expect(mocks.upsertLink.mock.calls[0][0].variables).toMatchObject({
      owner: 'callout-1',
      id: 'ref-1',
      uri: FILE_URI,
      title: 'Renamed file',
    });
    expect(mocks.deleteLink).not.toHaveBeenCalled();
  });
});
