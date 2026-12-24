import { act, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CalloutContributionType, CalloutFramingType } from '@/core/apollo/generated/graphql-schema';
import { rememberEditedMemoMarkdown } from '@/main/crdPages/memo/memoPreview';
import { LazyCalloutItem } from './LazyCalloutItem';

// The card subscribes to its new responses once on screen (WP-LIVE1); these tests do not exercise the push.
vi.mock('@/domain/collaboration/calloutContributions/post/useResponseCreatedSubscription', () => ({
  useResponseCreatedSubscription: () => undefined,
}));
// Assigned, not stubbed: the memo tests unstub their own globals.
globalThis.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof IntersectionObserver;

const mocks = vi.hoisted(() => ({
  hasCommentsRoom: true,
  commentsEnabled: true,
  framingMemo: undefined as { id: string; previewUrl?: string } | undefined,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

// The card renders from the feed's PostCard in the cache (021 FR-008); the mapped callout is stubbed below.
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useFragment: ({ fragmentName }: { fragmentName: string }) => ({
    complete: fragmentName === 'PostCard',
    data: { id: 'callout-1', contentKind: 'form', allowedResponseTypes: [], responseCount: 0 },
  }),
}));
// The card's response preview reads the page's space tree; this card's form framing needs none of it.
vi.mock('react-intersection-observer', () => ({ useInView: () => ({ ref: vi.fn(), inView: true }) }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  usePostDetailQuery: () => ({}),
}));
vi.mock('@/domain/space/hooks/useSpacePage', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/space/hooks/useSpacePage')>()),
  usePostResponses: () => ({ responses: [], complete: true, notServed: false }),
}));

const legacyCallout = () => ({
  id: 'callout-1',
  draft: false,
  contributions: [],
  comments: mocks.hasCommentsRoom ? { id: 'room-1', messages: [] } : undefined,
  framing: mocks.framingMemo
    ? { type: CalloutFramingType.Memo, profile: { displayName: 'Notes' }, memo: mocks.framingMemo }
    : { type: CalloutFramingType.Form, profile: { displayName: 'Survey' } },
  settings: {
    framing: { commentsEnabled: mocks.commentsEnabled },
    contribution: { allowedTypes: [CalloutContributionType.Post], enabled: false },
  },
});

vi.mock('../dataMappers/calloutDataMapper', async importOriginal => ({
  ...(await importOriginal<typeof import('../dataMappers/calloutDataMapper')>()),
  mapPostToCallout: () => legacyCallout(),
  mapCalloutDetailsToPostCard: () => ({ id: 'callout-1', type: 'post', title: 'Survey' }),
}));

vi.mock('@/crd/components/space/PostCard', () => ({
  PostCard: (props: { post: { framingMemoMarkdown?: string }; children?: ReactNode }) => (
    <div>
      <p data-testid="framing-memo">{props.post.framingMemoMarkdown ?? 'empty'}</p>
      {props.children}
    </div>
  ),
  PostCardData: {},
}));

vi.mock('./CalloutCommentsConnector', () => ({
  CalloutCommentsConnector: (props: {
    children: (slots: { thread: ReactNode; commentInput: ReactNode }) => ReactNode;
  }) => <>{props.children({ thread: null, commentInput: null })}</>,
}));

vi.mock('./CalloutFramingFormConnector', () => ({
  CalloutFramingFormConnector: () => <div data-testid="framing-form" />,
}));

vi.mock('@/main/crdPages/memo/CrdMemoDialog', () => ({ CrdMemoDialog: () => null }));
vi.mock('@/main/crdPages/memo/MemoSignedCopiesDialogConnector', () => ({
  MemoSignedCopiesDialogConnector: () => null,
}));
vi.mock('./CalloutDetailDialogConnector', () => ({ CalloutDetailDialogConnector: () => null }));
vi.mock('./CalloutSettingsConnector', () => ({ CalloutSettingsConnector: () => null }));
vi.mock('@/main/crdPages/topLevelPages/common/useSendMessageHandler', () => ({
  useMessageContributor: () => vi.fn(),
}));
vi.mock('./CalloutShareDialog', () => ({ CalloutShareDialog: () => null }));
vi.mock('./ContributionsPreviewConnector', () => ({ ContributionsPreviewConnector: () => null }));
vi.mock('./CalloutPollConnector', () => ({ CalloutPollConnector: () => null }));
vi.mock('./CalloutReactionsConnector', () => ({ CalloutReactionsConnector: () => null }));
vi.mock('./ContributorCollectionConnector', () => ({ ContributorCollectionConnector: () => null }));
vi.mock('./SpaceCollectionConnector', () => ({ SpaceCollectionConnector: () => null }));
vi.mock('./CollaboraFramingEditorOverlay', () => ({ CollaboraFramingEditorOverlay: () => null }));
vi.mock('./TaskBoardConnector', () => ({ TaskBoardConnector: () => null }));
vi.mock('./TaskBoardDialog', () => ({ TaskBoardDialog: () => null }));
vi.mock('../hooks/useCrdCalloutMoveActions', () => ({ useCrdCalloutMoveActions: () => undefined }));
vi.mock('../hooks/useMediaGalleryDirectUpload', () => ({
  useMediaGalleryDirectUpload: () => ({ triggerAddImages: vi.fn(), fileInputElement: null }),
}));

describe('LazyCalloutItem form framing', () => {
  beforeEach(() => {
    mocks.hasCommentsRoom = true;
    mocks.commentsEnabled = true;
    mocks.framingMemo = undefined;
  });

  it('renders exactly one form fill-in on a card with a comments room', () => {
    render(<LazyCalloutItem calloutId="callout-1" calloutsSetId="callouts-set-1" />);
    expect(screen.getAllByTestId('framing-form')).toHaveLength(1);
  });

  it('renders exactly one form fill-in on a card with comments disabled', () => {
    mocks.commentsEnabled = false;
    render(<LazyCalloutItem calloutId="callout-1" calloutsSetId="callouts-set-1" />);
    expect(screen.getAllByTestId('framing-form')).toHaveLength(1);
  });

  it('renders exactly one form fill-in on a card without a comments room', () => {
    mocks.hasCommentsRoom = false;
    render(<LazyCalloutItem calloutId="callout-1" calloutsSetId="callouts-set-1" />);
    expect(screen.getAllByTestId('framing-form')).toHaveLength(1);
  });
});

describe('LazyCalloutItem framing memo feed preview', () => {
  beforeEach(() => {
    mocks.hasCommentsRoom = true;
    mocks.commentsEnabled = true;
  });

  it('renders the memo preview file, then the edited text after its editor closes, with no reload', async () => {
    const fetchMock = vi.fn(async () => new Response('# From the preview file'));
    vi.stubGlobal('fetch', fetchMock);
    mocks.framingMemo = { id: 'feed-memo-1', previewUrl: '/api/files/feed-memo-1-preview' };
    render(<LazyCalloutItem calloutId="callout-1" calloutsSetId="callouts-set-1" />);
    expect(await screen.findByText('# From the preview file')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/files/feed-memo-1-preview',
      expect.objectContaining({ credentials: 'include' })
    );
    act(() => rememberEditedMemoMarkdown('feed-memo-1', '# Just edited'));
    expect(screen.getByTestId('framing-memo').textContent).toBe('# Just edited');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('shows the empty state and fetches nothing when the memo has no preview file', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    mocks.framingMemo = { id: 'feed-memo-2' };
    render(<LazyCalloutItem calloutId="callout-1" calloutsSetId="callouts-set-1" />);
    expect(screen.getByTestId('framing-memo').textContent).toBe('empty');
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
