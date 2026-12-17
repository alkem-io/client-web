import { useApolloClient, useFragment } from '@apollo/client';
import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useInView } from 'react-intersection-observer';
import {
  AuthorizationPrivilege,
  CalloutContributionType,
  CalloutFramingType,
} from '@/core/apollo/generated/graphql-schema';
import {
  PostCardFragmentDoc,
  StagePostPreviewFragmentDoc,
  usePostDetailQuery,
  useResponseCreatedSubscription,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { PostCardFragment, StagePostPreviewFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { isTaskBoardEnabled } from '@/crd/components/callout/task-board/taskBoard';
import { PostCard } from '@/crd/components/space/PostCard';
import { PostCardSkeleton } from '@/crd/components/space/PostCardSkeleton';
import { canRenameCollaboraDocument } from '@/domain/collaboration/calloutContributions/collaboraDocument/canRenameCollaboraDocument';
import type { FlowStateLayout } from '@/domain/collaboration/InnovationFlow/utils/resolveFlowStateLayout';
import buildGuestShareUrl from '@/domain/collaboration/whiteboard/utils/buildGuestShareUrl';
import { isPostNode, usePostResponses } from '@/domain/space/hooks/useSpacePage';
import { CrdMemoDialog } from '@/main/crdPages/memo/CrdMemoDialog';
import { MemoSignedCopiesDialogConnector } from '@/main/crdPages/memo/MemoSignedCopiesDialogConnector';
import { useMemoPreviewMarkdown } from '@/main/crdPages/memo/memoPreview';
import { useMessageContributor } from '@/main/crdPages/topLevelPages/common/useSendMessageHandler';
import CrdWhiteboardView from '@/main/crdPages/whiteboard/CrdWhiteboardView';
import {
  mapCalloutDetailsToPostCard,
  mapPostToCallout,
  ordinaryContributionTypes,
} from '../dataMappers/calloutDataMapper';
import { useCrdCalloutMoveActions } from '../hooks/useCrdCalloutMoveActions';
import { useMediaGalleryDirectUpload } from '../hooks/useMediaGalleryDirectUpload';
import { CalloutCommentsConnector } from './CalloutCommentsConnector';
import { CalloutDetailDialogConnector } from './CalloutDetailDialogConnector';
import { CalloutFramingFormConnector } from './CalloutFramingFormConnector';
import { CalloutPollConnector } from './CalloutPollConnector';
import { CalloutReactionsConnector } from './CalloutReactionsConnector';
import { CalloutSettingsConnector } from './CalloutSettingsConnector';
import { CalloutShareDialog } from './CalloutShareDialog';
import { CollaboraFramingEditorOverlay } from './CollaboraFramingEditorOverlay';
import { ContributionsPreviewConnector } from './ContributionsPreviewConnector';
import { ContributorCollectionConnector } from './ContributorCollectionConnector';
import { toCollaboraPreviewType } from './collaboraDocumentTypeMap';
import { SpaceCollectionConnector } from './SpaceCollectionConnector';
import { cardVariantFromServer } from './spaceCollectionCardVariant';
import { TaskBoardConnector } from './TaskBoardConnector';
import { TaskBoardDialog } from './TaskBoardDialog';

/** Two rows of the widest preview grid (upstream ContributionsPreviewConnector PREVIEW_PAGE_SIZE). */
const PREVIEW_RESPONSES_PAGE = 6;

type LazyCalloutItemProps = {
  calloutId: string;
  calloutsSetId: string | undefined;
  /** Ordered list of all callout ids in the feed — drives move actions (plan T063/T066). */
  orderedCalloutIds?: string[];
  /** Set-level Update privilege — gates the move/reorder menu items (FR-101). */
  canReorder?: boolean;
  /**
   * Force the description to start collapsed ("Read more"), ignoring the
   * space-level display-mode setting. Used by scoped search so matches render
   * compact regardless of how the tab is configured to browse.
   */
  forceDescriptionCollapsed?: boolean;
  layout?: FlowStateLayout;
  onClick?: () => void;
  onExpandClick?: () => void;
};

export function LazyCalloutItem({
  calloutId,
  calloutsSetId,
  orderedCalloutIds = [],
  canReorder = false,
  forceDescriptionCollapsed = false,
  layout,
  onClick,
  onExpandClick,
}: LazyCalloutItemProps) {
  // Share the legacy visibility boundary for the body and its live responses.
  const { ref: inViewRef, inView } = useInView({ delay: 500, trackVisibility: true, triggerOnce: true });
  const { data, complete } = useFragment<PostCardFragment>({
    fragment: PostCardFragmentDoc,
    fragmentName: 'PostCard',
    from: { __typename: 'Post', id: calloutId },
  });
  const { data: detail, error } = usePostDetailQuery({ variables: { id: calloutId }, skip: !inView || complete });
  if (error) throw error;
  const post = complete
    ? (data as PostCardFragment)
    : detail?.post && isPostNode(detail.post)
      ? detail.post
      : undefined;

  return (
    <div id={calloutId} ref={inViewRef}>
      {/* Own Suspense boundary: the card subtree pulls in lazily-loaded i18n namespaces
          (crd-reactions, crd-taskBoard) and chunks. Without a boundary here the first
          card to mount suspends up to the tab-level boundary, which swaps the ENTIRE
          feed for a spinner for a frame — the biggest single layout jump on the page
          (issue #10043). The fallback is the same skeleton, so nothing moves. */}
      {inView && post ? (
        <Suspense fallback={<PostCardSkeleton />}>
          <LazyCalloutItemContent
            post={post}
            calloutsSetId={calloutsSetId}
            orderedCalloutIds={orderedCalloutIds}
            canReorder={canReorder}
            forceDescriptionCollapsed={forceDescriptionCollapsed}
            layout={layout}
            onClick={onClick}
            onExpandClick={onExpandClick}
          />
        </Suspense>
      ) : (
        <PostCardSkeleton />
      )}
    </div>
  );
}

/**
 * Inner component rendered once the callout is loaded.
 * Separated so hooks can be called unconditionally.
 */
function LazyCalloutItemContent({
  post,
  calloutsSetId,
  orderedCalloutIds,
  canReorder,
  forceDescriptionCollapsed,
  layout,
  onClick,
  onExpandClick,
}: {
  post: PostCardFragment;
  calloutsSetId: string | undefined;
  orderedCalloutIds: string[];
  canReorder: boolean;
  forceDescriptionCollapsed: boolean;
  layout?: FlowStateLayout;
  onClick?: () => void;
  onExpandClick?: () => void;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  // A Tasks board (content kind task_board, H19) opens to the same detail dialog as any callout, with the board in
  // place of the responses; the board-only dialog opens from the fullscreen control or a task click in the inline board.
  const isBoard = post.contentKind === 'task_board' && isTaskBoardEnabled();
  const responseTypes = ordinaryContributionTypes(post.allowedResponseTypes);
  const onlyType = responseTypes.length === 1 ? responseTypes[0] : undefined;
  const client = useApolloClient();
  const { data: stagePreview, complete: hasStagePreview } = useFragment<StagePostPreviewFragment>({
    fragment: StagePostPreviewFragmentDoc,
    fragmentName: 'StagePostPreview',
    from: { __typename: 'Post', id: post.id },
  });
  const { ref: previewRef, inView: previewInView } = useInView({
    delay: 500,
    trackVisibility: true,
    triggerOnce: true,
  });
  const postResponses = usePostResponses(
    !hasStagePreview && !isBoard && responseTypes.length > 0 && previewInView ? calloutsSetId : undefined,
    post.id,
    { limit: onlyType === CalloutContributionType.Link ? 4 : PREVIEW_RESPONSES_PAGE }
  );
  const preview = hasStagePreview ? stagePreview.responses : undefined;
  const responses = preview?.edges.map(edge => edge.node) ?? postResponses.responses ?? [];
  const callout = mapPostToCallout(post, responses, calloutsSetId);
  useResponseCreatedSubscription({
    variables: { post: post.id },
    skip: !responseTypes.includes(CalloutContributionType.Post),
    onData: ({ data }) => {
      if (data.data?.responseCreated.contentKind === 'form_response') return;
      if (!hasStagePreview && !isBoard) {
        if (previewInView && calloutsSetId) void postResponses.refetch().catch(() => undefined);
        return;
      }
      void client
        .refetchQueries({
          include: ['SpaceStageFeed', 'PostDetail'],
          onQueryUpdated: query =>
            query.queryName === 'SpaceStageFeed'
              ? query.variables?.space === calloutsSetId
              : query.variables?.id === post.id,
        })
        .catch(() => undefined);
    },
  });
  const [boardDialogOpen, setBoardDialogOpen] = useState(false);
  // The task shown in its focused dialog on top of the board-only dialog.
  const [boardTaskId, setBoardTaskId] = useState<string | undefined>();
  // A task clicked in the inline board, waiting for the board-only dialog to
  // mount. Mounted in the same pass, the board dialog would hide the task
  // dialog from assistive technology.
  const [queuedBoardTaskId, setQueuedBoardTaskId] = useState<string | undefined>();
  useEffect(() => {
    if (!boardDialogOpen || !queuedBoardTaskId) return;
    setBoardTaskId(queuedBoardTaskId);
    setQueuedBoardTaskId(undefined);
  }, [boardDialogOpen, queuedBoardTaskId]);
  const [initialContributionId, setInitialContributionId] = useState<string | undefined>();
  const [initialMemoId, setInitialMemoId] = useState<string | undefined>();
  const [initialPostId, setInitialPostId] = useState<string | undefined>();
  // The gallery image the detail dialog opens on, set when a feed tile is clicked.
  const [initialMediaGalleryIndex, setInitialMediaGalleryIndex] = useState<number | undefined>();
  const [collaboraEditorOpen, setCollaboraEditorOpen] = useState(false);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  // Framing-direct-open state: clicking "Open Memo" / "Open Whiteboard" in the
  // feed launches the matching editor without going through the callout dialog.
  const [framingMemoOpen, setFramingMemoOpen] = useState(false);
  const [signedCopiesMemoId, setSignedCopiesMemoId] = useState<string>();
  const [framingWhiteboardOpen, setFramingWhiteboardOpen] = useState(false);
  const { t } = useTranslation('crd-space');
  const onMessageContributor = useMessageContributor();

  const card = mapCalloutDetailsToPostCard(callout, t);
  // The framing memo's feed preview is its collab-written .md (or what its editor just left), as in the dialog.
  const framingMemo = callout.framing.type === CalloutFramingType.Memo ? callout.framing.memo : undefined;
  const framingMemoMarkdown = useMemoPreviewMarkdown(
    framingMemo?.id,
    framingMemo?.previewUrl,
    card.framingMemoMarkdown
  );
  const postData = {
    ...card,
    framingMemoMarkdown,
    descriptionExpanded: !forceDescriptionCollapsed && !layout?.descriptionCollapsed,
    showPublishDetails: forceDescriptionCollapsed || layout?.showPublishDetails !== false,
  };

  // The hook must run unconditionally (rules of hooks), but the move menu items
  // are only offered when the user has Update on the calloutsSet. Passing
  // `undefined` makes `deriveCalloutMenuVisibility`'s `canMoveSet` false, so
  // non-privileged users (incl. non-members) never see reorder controls.
  const moveActionsRaw = useCrdCalloutMoveActions({
    calloutsSetId,
    orderedCalloutIds,
    calloutId: callout.id,
  });
  const moveActions = canReorder ? moveActionsRaw : undefined;

  // The second arg is the underlying entity id — memo id for memo contributions,
  // post id for post contributions. The detail-dialog connector splits them by
  // `contributionType` and uses each for the relevant overlay (memo edit,
  // post edit pencil → CrdPostContributionDialog, etc.). Without `postId`
  // plumbed through, the post-edit overlay would be gated on `postId &&
  // postContributionId` and silently no-op.
  const openDialog = (contributionId?: string, entityId?: string) => {
    setInitialContributionId(contributionId);
    const response = responses.find(item => item.id === contributionId);
    setInitialPostId(
      response?.contentKind === 'text' || response?.contentKind === 'task' ? (entityId ?? response.id) : undefined
    );
    setInitialMemoId(response?.content?.__typename === 'DocumentContent' ? response.content.document.id : undefined);
    setDialogOpen(true);
  };

  // The callout-header fullscreen icon opens the board dialog AND enters browser
  // fullscreen. requestFullscreen must run inside the click gesture, so it is
  // fired here (not in an effect after the dialog mounts).
  const openBoardFullscreen = () => {
    const request = document.documentElement.requestFullscreen?.();
    if (request) request.catch(() => {});
    setBoardDialogOpen(true);
  };

  const handleDialogClose = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setInitialContributionId(undefined);
      setInitialMemoId(undefined);
      setInitialPostId(undefined);
      setInitialMediaGalleryIndex(undefined);
    }
  };

  // A feed gallery tile opens the callout dialog with its carousel on that image;
  // the "+N more" tile passes no index and opens on the first.
  const handleOpenMediaGalleryAt = (index?: number) => {
    setInitialMediaGalleryIndex(index);
    openDialog();
    onClick?.();
  };

  const handleFramingMemoClose = () => setFramingMemoOpen(false);

  const framingMemoId = callout.framing.memo?.id;
  const framingWhiteboard = callout.framing.whiteboard;
  const handleOpenFraming =
    callout.framing.type === CalloutFramingType.Memo && framingMemoId
      ? () => setFramingMemoOpen(true)
      : callout.framing.type === CalloutFramingType.Whiteboard && framingWhiteboard
        ? () => setFramingWhiteboardOpen(true)
        : undefined;

  // Direct media-gallery upload from the feed PostCard (MUI parity, no edit-dialog
  // round-trip). Only enabled when the user has Update on the callout AND it has
  // a media-gallery framing.
  const canEditMediaGallery = callout.authorization?.myPrivileges?.includes(AuthorizationPrivilege.Update) ?? false;
  const isMediaGalleryFraming = callout.framing.type === CalloutFramingType.MediaGallery;
  const { triggerAddImages: handleAddMediaGalleryImages, fileInputElement: mediaGalleryFileInput } =
    useMediaGalleryDirectUpload({
      mediaGalleryId: callout.framing.mediaGallery?.id,
      existingVisuals: callout.framing.mediaGallery?.visuals ?? [],
      enabled: canEditMediaGallery && isMediaGalleryFraming,
    });

  // Gate the feed-level preview on the presence of `allowedTypes`, not on the
  // `enabled` flag. Turning both Members/Admins switches off sets
  // `enabled: false`, but the callout is still "a memo callout that collects
  // memos" — the `Contributions (n)` header and any existing contributions
  // must stay visible. The Add tile inside the preview is gated separately on
  // `canCreateContribution`.
  const hasContributionType = callout.settings.contribution.allowedTypes.length > 0;
  const collaboraDocumentId = callout.framing.collaboraDocument?.id;
  // Editor-header pencil: content editors (UPDATE_CONTENT) may rename too, not just UPDATE holders.
  const canRenameFramingDocument = canRenameCollaboraDocument({
    documentPrivileges: callout.framing.collaboraDocument?.authorization?.myPrivileges,
    calloutPrivileges: callout.authorization?.myPrivileges,
    includeContentEditors: true,
  });

  // Omit the bar entirely when the callout has no reactions summary (the server
  // module may not be deployed). The connector renders null in that case, but an
  // element is still truthy — passing it would render an empty padded section.
  const reactionsBar =
    callout.reactionsSummary == null ? undefined : (
      <CalloutReactionsConnector
        calloutId={callout.id}
        reactionsSummary={callout.reactionsSummary}
        canReact={callout.canReact}
        isPublished={!callout.draft}
      />
    );

  const plainContributionsPreview = hasContributionType ? (
    <div ref={previewRef}>
      <ContributionsPreviewConnector
        callout={callout}
        responses={responses}
        total={preview?.totalCount ?? postResponses.data?.post?.responses.totalCount ?? post.responseCount}
        responsesLoaded={Boolean(preview) || postResponses.responses !== undefined}
        onContributionClick={(contributionId, memoId) => openDialog(contributionId, memoId)}
        onShowRemaining={() => openDialog()}
        onOpenMemoSignedCopies={setSignedCopiesMemoId}
        isTaskBoard={isBoard}
      />
    </div>
  ) : undefined;

  const contributionsPreview = isBoard ? (
    <TaskBoardConnector
      calloutId={callout.id}
      fallback={plainContributionsPreview}
      onOpenTask={contributionId => {
        // Clicking a task in the inline preview presents it on top of the board
        // dialog: open the board dialog and the task's focused dialog above it.
        setBoardDialogOpen(true);
        setQueuedBoardTaskId(contributionId);
      }}
    />
  ) : (
    plainContributionsPreview
  );

  const pollPreview =
    callout.framing.type === CalloutFramingType.Poll ? <CalloutPollConnector callout={callout} /> : null;

  const formPreview =
    callout.framing.type === CalloutFramingType.Form ? <CalloutFramingFormConnector callout={callout} /> : null;

  // Contributor-collection callout body (feature 008): renders the self-updating
  // contributor cards/map for the active type. The callout accepts no
  // contributions, so it has no contributions-preview — only this body. The
  // negative margin pulls the body against the Card root's `gap-6` so the
  // filters sit close under the callout title.
  const contributorsPreview =
    callout.framing.type === CalloutFramingType.Contributors ? (
      <ContributorCollectionConnector calloutId={callout.id} className="-mt-4" />
    ) : null;

  // Spaces-collection callout body (feature 013): renders the host space's
  // subspaces as cards (name search + filters + empty state via the reused
  // SpaceSubspacesList). Like the contributors body, it accepts no contributions,
  // so it has no contributions-preview — only this body.
  const spacesPreview =
    callout.framing.type === CalloutFramingType.Spaces ? (
      <SpaceCollectionConnector
        calloutId={callout.id}
        cardVariant={cardVariantFromServer(callout.settings.framing.spaces?.cardVariant)}
        selectionMode={callout.settings.framing.selection?.mode}
        className="mt-2"
      />
    ) : null;

  // Without a comments room we can't wire the inline thread — fall back to the
  // dialog-only flow. The dialog itself handles its own "no room" rendering.
  const commentsRoomId = callout.comments?.id;
  const hasCommentsRoom = Boolean(commentsRoomId) && callout.comments !== undefined;
  // Mirrors MUI: when the admin disables commenting, suppress the comment input but keep
  // existing messages visible (read-only). PostCard hides the footer entirely when
  // commentsEnabled === false AND no messages exist.
  const commentsEnabled = callout.settings.framing.commentsEnabled;

  return (
    <>
      {hasCommentsRoom && commentsRoomId ? (
        <CalloutCommentsConnector
          roomId={commentsRoomId}
          roomData={callout.comments}
          open={commentsExpanded}
          onMessageContributor={onMessageContributor}
        >
          {({ thread, commentInput }) => (
            <PostCard
              post={postData}
              onClick={() => {
                openDialog();
                onClick?.();
              }}
              onOpenFraming={handleOpenFraming}
              onOpenMemoSignedCopies={
                framingMemoId && (postData.memoSignedCopiesCount ?? 0) > 0
                  ? () => setSignedCopiesMemoId(framingMemoId)
                  : undefined
              }
              onAddMediaGalleryImages={handleAddMediaGalleryImages}
              onOpenMediaGalleryAt={handleOpenMediaGalleryAt}
              settingsSlot={
                <CalloutSettingsConnector
                  callout={callout}
                  moveActions={moveActions}
                  onShare={() => setShareOpen(true)}
                  isTaskBoard={isBoard}
                />
              }
              onExpandClick={isBoard ? openBoardFullscreen : onExpandClick}
              expandIcon={isBoard ? 'fullscreen' : undefined}
              onOpenFramingDocument={collaboraDocumentId ? () => setCollaboraEditorOpen(true) : undefined}
              commentsSlot={thread}
              commentInputSlot={commentsEnabled ? commentInput : null}
              onCommentsExpandedChange={setCommentsExpanded}
              contributionsPreview={contributionsPreview}
              reactionsSlot={reactionsBar}
            >
              {pollPreview}
              {formPreview}
              {contributorsPreview}
              {spacesPreview}
            </PostCard>
          )}
        </CalloutCommentsConnector>
      ) : (
        <PostCard
          post={postData}
          onClick={() => {
            openDialog();
            onClick?.();
          }}
          onOpenFraming={handleOpenFraming}
          onOpenMemoSignedCopies={
            framingMemoId && (postData.memoSignedCopiesCount ?? 0) > 0
              ? () => setSignedCopiesMemoId(framingMemoId)
              : undefined
          }
          onAddMediaGalleryImages={handleAddMediaGalleryImages}
          onOpenMediaGalleryAt={handleOpenMediaGalleryAt}
          onCommentsClick={() => openDialog()}
          settingsSlot={
            <CalloutSettingsConnector
              callout={callout}
              moveActions={moveActions}
              onShare={() => setShareOpen(true)}
              isTaskBoard={isBoard}
            />
          }
          onExpandClick={isBoard ? openBoardFullscreen : onExpandClick}
          expandIcon={isBoard ? 'fullscreen' : undefined}
          onOpenFramingDocument={collaboraDocumentId ? () => setCollaboraEditorOpen(true) : undefined}
          contributionsPreview={contributionsPreview}
          reactionsSlot={reactionsBar}
        >
          {pollPreview}
          {formPreview}
          {contributorsPreview}
          {spacesPreview}
        </PostCard>
      )}
      {mediaGalleryFileInput}

      {isBoard && boardDialogOpen && (
        <TaskBoardDialog
          calloutId={callout.id}
          title={callout.framing.profile.displayName}
          open={boardDialogOpen}
          onOpenChange={setBoardDialogOpen}
          onOpenTask={setBoardTaskId}
        />
      )}

      <CalloutDetailDialogConnector
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        callout={callout}
        moveActions={moveActions}
        initialContributionId={initialContributionId}
        initialMemoId={initialMemoId}
        initialPostId={initialPostId}
        initialMediaGalleryIndex={initialMediaGalleryIndex}
        taskBoard={isBoard}
      />

      {/* A task's focused dialog opens on top of the board dialog, so it (and
          its edit/delete/share) must stack above it. */}
      {isBoard && boardTaskId && (
        <CalloutDetailDialogConnector
          open={true}
          onOpenChange={open => {
            if (!open) setBoardTaskId(undefined);
          }}
          callout={callout}
          initialContributionId={boardTaskId}
          elevated={true}
        />
      )}

      {collaboraDocumentId && (
        <CollaboraFramingEditorOverlay
          open={collaboraEditorOpen}
          collaboraDocumentId={collaboraDocumentId}
          title={callout.framing.collaboraDocument?.profile?.displayName ?? callout.framing.profile.displayName}
          documentType={toCollaboraPreviewType(callout.framing.collaboraDocument?.documentType)}
          canRename={canRenameFramingDocument}
          onClose={() => setCollaboraEditorOpen(false)}
          signingOrigin={{ kind: 'framing', calloutId: callout.id }}
        />
      )}
      {framingMemoOpen && framingMemoId && (
        <CrdMemoDialog
          open={true}
          memoId={framingMemoId}
          fallbackTitle={callout.framing.profile.displayName}
          isContribution={false}
          signingOrigin={{ kind: 'framing', calloutId: callout.id }}
          onClose={handleFramingMemoClose}
        />
      )}

      {signedCopiesMemoId && (
        <MemoSignedCopiesDialogConnector
          open={true}
          memoId={signedCopiesMemoId}
          onOpenChange={open => !open && setSignedCopiesMemoId(undefined)}
        />
      )}

      {framingWhiteboardOpen && framingWhiteboard && (
        <CrdWhiteboardView
          whiteboardId={framingWhiteboard.id}
          whiteboard={framingWhiteboard}
          authorization={framingWhiteboard.authorization}
          whiteboardShareUrl={callout.framing.profile.url}
          guestShareUrl={buildGuestShareUrl(framingWhiteboard.id ?? framingWhiteboard.nameID ?? undefined)}
          readOnlyDisplayName={true}
          displayName={callout.framing.profile.displayName}
          preventWhiteboardDeletion={true}
          loadingWhiteboards={false}
          backToWhiteboards={() => setFramingWhiteboardOpen(false)}
          signingOrigin={{ kind: 'framing', calloutId: callout.id }}
        />
      )}

      <CalloutShareDialog open={shareOpen} onOpenChange={setShareOpen} callout={callout} />
    </>
  );
}
