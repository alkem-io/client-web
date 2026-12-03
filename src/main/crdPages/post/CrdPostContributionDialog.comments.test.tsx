import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { CrdPostContributionDialog } from './CrdPostContributionDialog';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

vi.mock('@/core/apollo/generated/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated/apollo-hooks')>()),
  // A post that DOES have a comments room — the interesting case: the room exists,
  // so any edit-mode comment surface would render.
  useCalloutContributionCommentsQuery: () => ({
    data: { lookup: { contribution: { post: { comments: { id: 'room-1', messagesCount: 2, messages: [] } } } } },
  }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  usePostContributionSettingsQuery: () => ({
    data: {
      post: {
        id: 'post-1',
        contentKind: 'text',
        about: { displayName: 'Original title', description: 'Original description' },
        tags: [],
        links: [],
        can: { delete: false, move: false },
      },
    },
    loading: false,
  }),
  usePostContributionCreateMutation: () => [vi.fn(), { loading: false }],
  usePostContributionUpdateMutation: () => [vi.fn(), { loading: false }],
  usePostContributionUpsertLinkMutation: () => [vi.fn()],
  usePostContributionDeleteLinkMutation: () => [vi.fn()],
  usePostContributionMoveMutation: () => [vi.fn()],
  useCalloutDeletePostMutation: () => [vi.fn()],
}));
vi.mock('@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails', () => ({
  useCachedPost: () => undefined,
}));
vi.mock('@/domain/space/hooks/useSpacePage', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/space/hooks/useSpacePage')>()),
  useSpaceTree: () => ({ tree: undefined }),
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({
  MarkdownEditor: ({ value }: { value: string }) => <textarea aria-label="description" defaultValue={value} />,
}));
vi.mock('@/crd/forms/references/ReferencesEditor', () => ({ ReferencesEditor: () => null }));
vi.mock('@/crd/forms/tags-input', () => ({ TagsInput: () => null }));
// Marked, not stubbed to null: the whole point is whether it is mounted at all.
vi.mock('@/main/crdPages/space/callout/CalloutCommentsConnector', () => ({
  CalloutCommentsConnector: () => <div data-testid="post-comments">comments</div>,
}));
vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({ useStorageConfigContext: () => undefined }));
vi.mock('@/main/crdPages/markdown/useMarkdownEditorIntegration', () => ({
  useMarkdownEditorIntegration: () => ({ onImageUpload: vi.fn(), iframeAllowedUrls: [], onError: vi.fn() }),
}));
vi.mock('@/main/crdPages/utils/useReferenceFileUpload', () => ({
  useReferenceFileUpload: () => ({ onFileUpload: vi.fn(), accept: '' }),
}));

const editProps = {
  mode: 'edit',
  calloutId: 'callout-1',
  postId: 'post-1',
  contributionId: 'contribution-1',
} as const;

describe('CrdPostContributionDialog — no comment surface inside the edit form', () => {
  test('editing a post response shows the form without a comment surface below it', async () => {
    render(<CrdPostContributionDialog {...editProps} open={true} onOpenChange={vi.fn()} />);

    // The form is up...
    expect(await screen.findByDisplayValue('Original title')).toBeInTheDocument();
    // ...and the comment box is not in the way.
    expect(screen.queryByTestId('post-comments')).not.toBeInTheDocument();
  });

  test('editing a task on a board shows the form without a comment surface below it', async () => {
    render(<CrdPostContributionDialog {...editProps} isTaskBoard={true} open={true} onOpenChange={vi.fn()} />);

    expect(await screen.findByDisplayValue('Original title')).toBeInTheDocument();
    expect(screen.queryByTestId('post-comments')).not.toBeInTheDocument();
  });
});
