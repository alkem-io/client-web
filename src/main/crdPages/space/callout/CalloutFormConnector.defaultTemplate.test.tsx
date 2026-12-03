/**
 * The default-template auto-load clamps the template to the framings the viewer is offered, and
 * that depends on the admin privilege. It must therefore wait for the space / subspace permission
 * contexts to finish loading — their loading default is `canUpdate: false`, which would clear an
 * admin's default Form template to None for good.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  handleCreateCallout: vi.fn(),
  spaceCanUpdate: false,
  subspaceId: '',
  subspaceCanUpdate: false,
  spaceLoading: false,
  subspaceLoading: false,
  parentSpaceId: undefined as string | undefined,
  loadTemplate: vi.fn(),
  materialize: vi.fn(),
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
  useSettingsUpdateTemplatePostMutation: () => [vi.fn(async () => ({ data: {} })), { loading: false }],
  useSpaceSettingsUpsertLinkMutation: () => [vi.fn(async () => ({ data: {} }))],
  useSpaceSettingsDeleteLinkMutation: () => [vi.fn(async () => ({ data: {} }))],
  useCalloutSetReferencesMutation: () => [vi.fn(async () => ({ data: {} }))],
  // the poll is the callout's post: its close/reopen is the native setPollStatus
  useCalloutSetPollStatusMutation: () => [vi.fn()],
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useCreateReferenceOnProfileMutation: () => [vi.fn()],
  useDeleteReferenceMutation: () => [vi.fn()],
}));

vi.mock('@/domain/space/context/useSpace', () => ({
  useSpace: () => ({
    space: { about: { membership: { roleSetID: 'role-set-1' } } },
    entitlements: [],
    permissions: { canUpdate: mocks.spaceCanUpdate },
    loading: mocks.spaceLoading,
  }),
}));

vi.mock('@/domain/space/hooks/useSubSpace', () => ({
  useSubSpace: () => ({
    subspace: { id: mocks.subspaceId },
    permissions: { canUpdate: mocks.subspaceCanUpdate },
    loading: mocks.subspaceLoading,
  }),
}));

vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({
  default: () => ({ spaceId: 'space-1', parentSpaceId: mocks.parentSpaceId }),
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
  useCalloutCreation: () => ({ handleCreateCallout: mocks.handleCreateCallout, loading: false }),
}));

vi.mock('@/domain/collaboration/whiteboard/WhiteboardDraft/useWhiteboardDraft', () => ({
  useWhiteboardDraft: () => ({
    loading: false,
    discard: vi.fn(),
    handle: undefined,
    materialize: mocks.materialize,
    consumed: vi.fn(),
  }),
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

vi.mock('@/main/crdPages/templates/loadCalloutTemplateFormValues', () => ({
  useLoadCalloutTemplateFormValues:
    () =>
    (...args: unknown[]) =>
      mocks.loadTemplate(...args),
}));

const { CalloutFormConnector } = await import('./CalloutFormConnector');

const ui = () => (
  <CalloutFormConnector
    open={true}
    onOpenChange={vi.fn()}
    mode="create"
    calloutsSetId="set-1"
    defaultTemplateId="template-form"
  />
);

const hasChip = (labelKey: string) => screen.queryByRole('radio', { name: labelKey }) !== null;

describe('CalloutFormConnector — default template waits for the permission contexts', () => {
  beforeEach(() => {
    mocks.spaceCanUpdate = false;
    mocks.subspaceId = '';
    mocks.subspaceCanUpdate = false;
    mocks.spaceLoading = false;
    mocks.subspaceLoading = false;
    mocks.parentSpaceId = undefined;
    mocks.loadTemplate.mockReset();
    mocks.loadTemplate.mockResolvedValue({ framingChip: 'form', title: 'From template' });
  });

  test('an admin keeps the default Form template when permissions finish loading after the dialog opens', async () => {
    mocks.spaceLoading = true;
    mocks.spaceCanUpdate = false;
    const { rerender } = render(ui());
    // Nothing is loaded (let alone clamped) while the permissions are at their loading default.
    expect(mocks.loadTemplate).not.toHaveBeenCalled();

    mocks.spaceLoading = false;
    mocks.spaceCanUpdate = true;
    rerender(ui());

    await waitFor(() => expect(mocks.loadTemplate).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.getByRole('radio', { name: 'callout.form' })).toBeChecked());
  });

  test('a non-admin is still clamped to None once permissions have loaded', async () => {
    mocks.spaceLoading = true;
    const { rerender } = render(ui());
    expect(mocks.loadTemplate).not.toHaveBeenCalled();

    mocks.spaceLoading = false;
    rerender(ui());

    await waitFor(() => expect(mocks.loadTemplate).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.getByDisplayValue('From template')).toBeInTheDocument());
    expect(hasChip('callout.form')).toBe(false);
  });

  test('on a subspace page it also waits for the subspace permissions', async () => {
    mocks.parentSpaceId = 'space-1';
    mocks.subspaceLoading = true;
    mocks.spaceCanUpdate = true; // level-zero admin, not a subspace admin
    const { rerender } = render(ui());
    expect(mocks.loadTemplate).not.toHaveBeenCalled();

    mocks.subspaceId = 'sub-1';
    mocks.subspaceCanUpdate = true;
    mocks.subspaceLoading = false;
    rerender(ui());

    await waitFor(() => expect(mocks.loadTemplate).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.getByRole('radio', { name: 'callout.form' })).toBeChecked());
  });
});

describe("CalloutFormConnector — a template's response-default whiteboard", () => {
  beforeEach(() => {
    mocks.spaceLoading = false;
    mocks.subspaceLoading = false;
    mocks.parentSpaceId = undefined;
    mocks.handleCreateCallout.mockReset().mockResolvedValue({ id: 'callout-1' });
    mocks.materialize.mockReset();
    mocks.loadTemplate.mockReset().mockResolvedValue({
      framingChip: 'none',
      title: 'From template',
      responseType: 'whiteboard',
      contributionDefaults: {
        defaultDisplayName: '',
        postDescription: '',
        whiteboardContentAvailable: true,
        sourceCalloutId: 'template-post',
      },
    });
  });

  const publish = async () => {
    render(ui());
    await waitFor(() => expect(screen.getByDisplayValue('From template')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /forms\.publish/i }));
  };

  test('is copied into the draft the new callout adopts, before the callout is created', async () => {
    mocks.materialize.mockResolvedValue({ whiteboardID: 'draft-1', sourceKey: ':template-post' });
    await publish();

    await waitFor(() => expect(mocks.handleCreateCallout).toHaveBeenCalledOnce());
    expect(mocks.materialize).toHaveBeenCalledOnce();
    expect(mocks.handleCreateCallout.mock.calls[0][0].contributionDefaults).toMatchObject({
      sourceCalloutID: 'template-post',
      draftWhiteboardID: 'draft-1',
    });
  });

  test('a refused copy keeps the form open and creates nothing', async () => {
    mocks.materialize.mockResolvedValue(undefined);
    await publish();

    await waitFor(() => expect(mocks.materialize).toHaveBeenCalledOnce());
    expect(mocks.handleCreateCallout).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue('From template')).toBeInTheDocument();
  });
});
