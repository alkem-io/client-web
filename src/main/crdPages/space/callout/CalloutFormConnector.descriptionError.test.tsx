/**
 * Regression cover for the silent-save defect reported on acceptance: with an
 * over-long callout description the Publish button stayed enabled, submit
 * aborted inside `validate()`, and nothing was rendered — `description` was the
 * only error key the form could produce that this connector never displayed.
 */
import { ApolloError } from '@apollo/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { CalloutFramingType } from '@/core/apollo/generated/graphql-schema';
import { LONG_MARKDOWN_TEXT_LENGTH } from '@/core/ui/forms/field-length.constants';

/**
 * `t` is stubbed to echo its key, so this is the key the description error
 * resolves to — the shared, count-free length message.
 */
const MAX_LENGTH_MESSAGE = 'crd-common:components.wysiwyg-editor.validation.maxLength';

const handleCreateCallout = vi.fn();
const { notify } = vi.hoisted(() => ({ notify: vi.fn() }));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params && 'count' in params ? `${key}:${params.count}` : key,
  }),
}));

const markdownEditorProps = vi.fn();

vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({
  MarkdownEditor: (props: {
    value: string;
    onChange: (next: string) => void;
    maxLength?: number;
    error?: string;
    placeholder?: string;
  }) => {
    markdownEditorProps(props);
    return (
      <>
        <textarea
          aria-label={props.placeholder === 'framing.memoPlaceholder' ? 'memo-editor' : 'description-editor'}
          value={props.value}
          onChange={e => props.onChange(e.target.value)}
        />
        {props.error && <p aria-live="polite">{props.error}</p>}
      </>
    );
  },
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

vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({
  default: () => ({ spaceId: 'space-1' }),
}));

vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({
  StorageConfigContextProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useStorageConfigContext: () => ({ storageBucketId: 'bucket-1' }),
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));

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
  useCalloutCreation: () => ({ handleCreateCallout, loading: false }),
}));

vi.mock('@/domain/collaboration/whiteboard/WhiteboardDraft/useWhiteboardDraft', () => ({
  useWhiteboardDraft: () => ({ loading: false, discard: vi.fn(), handle: undefined }),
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

vi.mock('@/domain/collaboration/whiteboard/WhiteboardDraft/useWhiteboardDraftPreviewUrl', () => ({
  useWhiteboardDraftPreviewUrl: () => undefined,
}));
vi.mock('./ResponseDefaultsConnector', () => ({ ResponseDefaultsConnector: () => null }));
vi.mock('./TemplateImportConnector', () => ({ TemplateImportConnector: () => null }));

const { CalloutFormConnector } = await import('./CalloutFormConnector');

const openForm = () => {
  render(<CalloutFormConnector open={true} onOpenChange={vi.fn()} mode="create" calloutsSetId="set-1" />);
  fireEvent.change(screen.getByLabelText('forms.titleLabel'), { target: { value: 'A valid title' } });
  return {
    typeDescription: (value: string) =>
      fireEvent.change(screen.getByLabelText('description-editor'), { target: { value } }),
    publish: () => fireEvent.click(screen.getByRole('button', { name: /forms\.publish/i })),
  };
};

describe('CalloutFormConnector — over-long description feedback', () => {
  beforeEach(() => {
    handleCreateCallout.mockClear();
    markdownEditorProps.mockClear();
    notify.mockClear();
  });

  // The native client has no global error link: a refused create must be reported by the dialog itself.
  test('a refused create shows the error instead of failing silently', async () => {
    handleCreateCallout.mockRejectedValueOnce(
      new ApolloError({
        graphQLErrors: [{ message: 'invalid', path: ['createPost'], extensions: { code: 'VALIDATION' } }],
      })
    );
    openForm().publish();

    await waitFor(() =>
      expect(notify).toHaveBeenCalledExactlyOnceWith(
        'apollo.errors.userMessages.validation.inputValidation',
        'error',
        undefined
      )
    );
  });

  test('the error appears live as soon as the limit is crossed, before any submit', () => {
    const form = openForm();
    form.typeDescription('a'.repeat(LONG_MARKDOWN_TEXT_LENGTH));
    expect(screen.queryByText(MAX_LENGTH_MESSAGE)).not.toBeInTheDocument();

    form.typeDescription('a'.repeat(LONG_MARKDOWN_TEXT_LENGTH + 1));
    expect(screen.getByText(MAX_LENGTH_MESSAGE)).toBeInTheDocument();
  });

  test('a duplicate poll option refusal shows the same wording as the form validation once', async () => {
    handleCreateCallout.mockRejectedValueOnce(
      new ApolloError({
        graphQLErrors: [{ message: 'poll options must be unique', extensions: { code: 'DUPLICATE_POLL_OPTION' } }],
      })
    );
    openForm().publish();
    await waitFor(() =>
      expect(notify).toHaveBeenCalledExactlyOnceWith('formForm.validation.optionsDuplicate', 'error')
    );
  });

  test('publishes the text typed in a new post memo', async () => {
    const form = openForm();
    fireEvent.click(screen.getByRole('radio', { name: 'callout.memo' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'memo-editor' }), { target: { value: 'Notes for tomorrow' } });
    form.publish();

    await waitFor(() =>
      expect(handleCreateCallout).toHaveBeenCalledWith(
        expect.objectContaining({
          framing: expect.objectContaining({ memo: expect.objectContaining({ markdown: 'Notes for tomorrow' }) }),
        }),
        undefined
      )
    );
  });

  test('publishes a memo and a task board together', async () => {
    const form = openForm();
    fireEvent.click(screen.getByRole('radio', { name: 'callout.memo' }));
    fireEvent.click(screen.getByRole('radio', { name: 'create.option' }));
    form.publish();

    await waitFor(() =>
      expect(handleCreateCallout).toHaveBeenCalledWith(
        expect.objectContaining({
          framing: expect.objectContaining({ type: CalloutFramingType.Memo }),
          taskBoard: expect.anything(),
        }),
        undefined
      )
    );
    expect(screen.queryByText('validation.taskBoardFraming')).not.toBeInTheDocument();
  });

  test('shows why a poll and task board cannot be published together', async () => {
    const form = openForm();
    await userEvent.click(screen.getByRole('button', { name: 'forms.moreFramingTypesHeading' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'callout.poll' }));
    fireEvent.click(screen.getByRole('radio', { name: 'create.option' }));
    form.publish();
    expect(screen.getByText('validation.taskBoardFraming')).toHaveAttribute('role', 'alert');
    expect(handleCreateCallout).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('radio', { name: 'callout.whiteboard' }));
    expect(screen.queryByText('validation.taskBoardFraming')).not.toBeInTheDocument();
  });

  test('the footer is blocked with the description-too-long hint while over the limit', () => {
    const form = openForm();
    expect(screen.getByRole('button', { name: /forms\.publish/i })).not.toHaveAttribute('aria-describedby');

    form.typeDescription('a'.repeat(LONG_MARKDOWN_TEXT_LENGTH + 1));
    const describedBy = screen.getByRole('button', { name: /forms\.publish/i }).getAttribute('aria-describedby');
    expect(document.getElementById(describedBy as string)).toHaveTextContent('forms.descriptionTooLongHint');
  });

  test('a missing title takes priority over the description hint', () => {
    const form = openForm();
    form.typeDescription('a'.repeat(LONG_MARKDOWN_TEXT_LENGTH + 1));
    fireEvent.change(screen.getByLabelText('forms.titleLabel'), { target: { value: '' } });

    const publish = screen.getByRole('button', { name: /forms\.publish/i });
    const describedBy = publish.getAttribute('aria-describedby');
    expect(document.getElementById(describedBy as string)).toHaveTextContent('forms.titleRequiredHint');
  });

  test('clicking a blocked Publish does not submit', () => {
    const form = openForm();
    form.typeDescription('a'.repeat(LONG_MARKDOWN_TEXT_LENGTH + 1));
    form.publish();
    expect(handleCreateCallout).not.toHaveBeenCalled();
  });

  test('the editor counter is bounded by the same limit the validator enforces', () => {
    openForm();
    const props = markdownEditorProps.mock.calls[markdownEditorProps.mock.calls.length - 1][0];
    expect(props.maxLength).toBe(LONG_MARKDOWN_TEXT_LENGTH);
  });

  test('renders the description error instead of failing silently', () => {
    const form = openForm();
    form.typeDescription('a'.repeat(LONG_MARKDOWN_TEXT_LENGTH + 1));
    form.publish();

    expect(screen.getByText(MAX_LENGTH_MESSAGE)).toBeInTheDocument();
    expect(handleCreateCallout).not.toHaveBeenCalled();
  });

  // The limit counts raw markdown, so the surfaced error must not quote a figure
  // the author has no way to check their own text against.
  test('the surfaced error quotes no character figure', () => {
    const form = openForm();
    form.typeDescription('a'.repeat(LONG_MARKDOWN_TEXT_LENGTH + 1));
    form.publish();

    expect(screen.getByText(MAX_LENGTH_MESSAGE).textContent).not.toMatch(/\d/);
  });

  test('announces the error so it is not missed on submit', () => {
    const form = openForm();
    form.typeDescription('a'.repeat(LONG_MARKDOWN_TEXT_LENGTH + 1));
    form.publish();

    expect(screen.getByText(MAX_LENGTH_MESSAGE)).toHaveAttribute('aria-live', 'polite');
  });

  test('a description under the limit submits without a description error', () => {
    const form = openForm();
    form.typeDescription('a'.repeat(20000));
    form.publish();

    expect(screen.queryByText(MAX_LENGTH_MESSAGE)).not.toBeInTheDocument();
    expect(handleCreateCallout).toHaveBeenCalled();
  });
});
