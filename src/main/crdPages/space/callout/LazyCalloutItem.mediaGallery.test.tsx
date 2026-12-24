import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CalloutContributionType, CalloutFramingType } from '@/core/apollo/generated/graphql-schema';
import { LazyCalloutItem } from './LazyCalloutItem';

vi.mock('@/domain/collaboration/calloutContributions/post/useResponseCreatedSubscription', () => ({
  useResponseCreatedSubscription: () => undefined,
}));
globalThis.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof IntersectionObserver;

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useFragment: ({ fragmentName }: { fragmentName: string }) => ({
    complete: fragmentName === 'PostCard',
    data: { id: 'callout-1', contentKind: 'media_gallery', allowedResponseTypes: [], responseCount: 0 },
  }),
}));
vi.mock('react-intersection-observer', () => ({ useInView: () => ({ ref: vi.fn(), inView: true }) }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  usePostDetailQuery: () => ({}),
}));
vi.mock('@/domain/space/hooks/useSpacePage', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/space/hooks/useSpacePage')>()),
  usePostResponses: () => ({ responses: [], complete: true, notServed: false }),
}));

vi.mock('../dataMappers/calloutDataMapper', async importOriginal => ({
  ...(await importOriginal<typeof import('../dataMappers/calloutDataMapper')>()),
  mapPostToCallout: () => ({
    id: 'callout-1',
    draft: false,
    contributions: [],
    comments: undefined,
    framing: {
      type: CalloutFramingType.MediaGallery,
      profile: { displayName: 'Gallery' },
      mediaGallery: { id: 'gallery-1', visuals: [] },
    },
    settings: {
      framing: { commentsEnabled: false },
      contribution: { allowedTypes: [CalloutContributionType.Post], enabled: false },
    },
  }),
  mapCalloutDetailsToPostCard: () => ({ id: 'callout-1', type: 'mediaGallery', title: 'Gallery' }),
}));

// Stands in for the feed card: one control per way of opening the callout.
vi.mock('@/crd/components/space/PostCard', () => ({
  PostCard: (props: { onClick?: () => void; onOpenMediaGalleryAt?: (index?: number) => void }) => (
    <div>
      <button type="button" onClick={() => props.onOpenMediaGalleryAt?.(2)}>
        third image
      </button>
      <button type="button" onClick={() => props.onOpenMediaGalleryAt?.()}>
        more images
      </button>
      <button type="button" onClick={props.onClick}>
        title
      </button>
    </div>
  ),
  PostCardData: {},
}));

// Stands in for the detail dialog: reports whether it is open and on which image.
vi.mock('./CalloutDetailDialogConnector', () => ({
  CalloutDetailDialogConnector: (props: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialMediaGalleryIndex?: number;
  }) =>
    props.open ? (
      <div>
        <p data-testid="dialog-image">{String(props.initialMediaGalleryIndex)}</p>
        <button type="button" onClick={() => props.onOpenChange(false)}>
          close
        </button>
      </div>
    ) : null,
}));

vi.mock('./CalloutCommentsConnector', () => ({ CalloutCommentsConnector: () => null }));
vi.mock('./CalloutFramingFormConnector', () => ({ CalloutFramingFormConnector: () => null }));
vi.mock('@/main/crdPages/memo/CrdMemoDialog', () => ({ CrdMemoDialog: () => null }));
vi.mock('@/main/crdPages/memo/MemoSignedCopiesDialogConnector', () => ({
  MemoSignedCopiesDialogConnector: () => null,
}));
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

describe('LazyCalloutItem media gallery framing', () => {
  it('opens the callout dialog on the image whose feed tile was clicked', async () => {
    const user = userEvent.setup();
    render(<LazyCalloutItem calloutId="callout-1" calloutsSetId="callouts-set-1" />);

    await user.click(screen.getByRole('button', { name: 'third image' }));

    expect(screen.getByTestId('dialog-image').textContent).toBe('2');
  });

  it('opens on the first image from the "+N more" tile', async () => {
    const user = userEvent.setup();
    render(<LazyCalloutItem calloutId="callout-1" calloutsSetId="callouts-set-1" />);

    await user.click(screen.getByRole('button', { name: 'more images' }));

    expect(screen.getByTestId('dialog-image').textContent).toBe('undefined');
  });

  it('forgets the clicked image once the dialog closes', async () => {
    const user = userEvent.setup();
    render(<LazyCalloutItem calloutId="callout-1" calloutsSetId="callouts-set-1" />);

    await user.click(screen.getByRole('button', { name: 'third image' }));
    await user.click(screen.getByRole('button', { name: 'close' }));
    await user.click(screen.getByRole('button', { name: 'title' }));

    expect(screen.getByTestId('dialog-image').textContent).toBe('undefined');
  });
});
