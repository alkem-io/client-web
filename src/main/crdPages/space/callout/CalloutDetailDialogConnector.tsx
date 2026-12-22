import { ApolloError } from '@apollo/client';
import { Maximize } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AuthorizationPrivilege,
  CalloutContributionType,
  CalloutFramingType,
} from '@/core/apollo/generated/graphql-schema';
import { useCalloutDeletePostMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import type { PostBodyFragment, ResponseCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { error as logError } from '@/core/logging/sentry/log';
import { useDialogTitle } from '@/core/routing/useDialogTitle';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { CalloutDetailDialog } from '@/crd/components/callout/CalloutDetailDialog';
import { CalloutPostPreview } from '@/crd/components/callout/CalloutPostPreview';
import { CalloutWhiteboardContributionPreview } from '@/crd/components/callout/CalloutWhiteboardContributionPreview';
import { ShareButton } from '@/crd/components/common/ShareButton';
import { ContributionLinkList } from '@/crd/components/contribution/ContributionLinkList';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { useDialogCloseGuard } from '@/crd/components/dialogs/useDialogCloseGuard';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import { formatRelativeFromNow } from '@/crd/lib/dateTimeFormat';
import { Button } from '@/crd/primitives/button';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import { useCachedPost } from '@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails';
import { canRenameCollaboraDocument } from '@/domain/collaboration/calloutContributions/collaboraDocument/canRenameCollaboraDocument';
import useCalloutCollaborationPermissions from '@/domain/collaboration/calloutContributions/useCalloutContributions/useCalloutCollaborationPermissions';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { usePostResponses } from '@/domain/space/hooks/useSpacePage';
import { CrdMemoDialog } from '@/main/crdPages/memo/CrdMemoDialog';
import { MemoSignedCopiesDialogConnector } from '@/main/crdPages/memo/MemoSignedCopiesDialogConnector';
import type { CalloutMoveActions } from '@/main/crdPages/space/hooks/useCrdCalloutMoveActions';
import { useMessageContributor } from '@/main/crdPages/topLevelPages/common/useSendMessageHandler';
import type { MemoSigningRestoreIntent } from '@/main/ui/layout/MemoSigningReturnContext';
import {
  getCalloutContributionType,
  mapCalloutDetailsToDialogData,
  mapReferenceToStripData,
} from '../dataMappers/calloutDataMapper';
import { postCommentRoom } from '../dataMappers/commentDataMapper';
import {
  type ContributionCardData,
  mapContributionToLinkItem,
  mapResponseToCardData,
} from '../dataMappers/contributionDataMapper';
import { CalloutCommentsConnector } from './CalloutCommentsConnector';
import { CalloutFramingFormConnector } from './CalloutFramingFormConnector';
import { CalloutPollConnector } from './CalloutPollConnector';
import { CalloutReactionsConnector } from './CalloutReactionsConnector';
import { CalloutSettingsConnector } from './CalloutSettingsConnector';
import { CalloutShareDialog } from './CalloutShareDialog';
import { CallToActionFramingConnector } from './CallToActionFramingConnector';
import { CollaboraFramingConnector } from './CollaboraFramingConnector';
import { CollaboraFramingEditorOverlay } from './CollaboraFramingEditorOverlay';
import { ContributionGridConnector } from './ContributionGridConnector';
import { ContributorCollectionConnector } from './ContributorCollectionConnector';
import { toCollaboraPreviewType } from './collaboraDocumentTypeMap';
import { DocumentContributionAddConnector } from './DocumentContributionAddConnector';
import { DocumentContributionConnector } from './DocumentContributionConnector';
import { LinkContributionAddConnector } from './LinkContributionAddConnector';
import { LinkContributionEditConnector } from './LinkContributionEditConnector';
import { MediaGalleryFramingConnector } from './MediaGalleryFramingConnector';
import { MemoContributionAddConnector } from './MemoContributionAddConnector';
import { MemoContributionConnector } from './MemoContributionConnector';
import { MemoFramingConnector } from './MemoFramingConnector';
import { PostContributionAddConnector } from './PostContributionAddConnector';
import { PostContributionConnector } from './PostContributionConnector';
import { SpaceCollectionConnector } from './SpaceCollectionConnector';
import { cardVariantFromServer } from './spaceCollectionCardVariant';
import { TaskBoardConnector } from './TaskBoardConnector';
import { TaskBoardDialog } from './TaskBoardDialog';
import { WhiteboardContributionAddConnector } from './WhiteboardContributionAddConnector';
import { WhiteboardContributionConnector } from './WhiteboardContributionConnector';
import { WhiteboardFramingConnector } from './WhiteboardFramingConnector';

type PostContent = NonNullable<PostBodyFragment['content']>;
type TaskBoardContent = Extract<PostContent, { __typename: 'TaskBoardContent' }>;
type DocumentContent = Extract<PostContent, { __typename: 'DocumentContent' }> | null | undefined;
const documentOf = (response: ResponseCardFragment | undefined) =>
  response?.contentKind === 'document' ? (response.content as DocumentContent)?.document : undefined;
const actorAuthor = (actor: ResponseCardFragment['author']) =>
  actor?.about
    ? {
        name: actor.about.displayName ?? '',
        avatarUrl: aboutImage(actor.about, 'avatar')?.uri,
        profileUrl: actor.url ?? undefined,
      }
    : undefined;

type CalloutDetailDialogConnectorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  callout: CalloutDetailsModelExtended;
  /** If set, the matching contribution dialog opens immediately on top of the callout dialog.
   *  Routed to whiteboard / memo / post overlay based on `callout.settings.contribution.type`. */
  initialContributionId?: string;
  /** For memo contributions only: the underlying memo id (the contribution wrapper id goes into `initialContributionId`). */
  initialMemoId?: string;
  /** For post contributions only: the underlying post id (the contribution wrapper id goes into `initialContributionId`). */
  initialPostId?: string;
  /** Media-gallery framing only: the image the gallery carousel opens on. Defaults to the first. */
  initialMediaGalleryIndex?: number;
  /** Move-action prop bag forwarded from the feed (plan T064) so the detail-dialog's 3-dots menu offers the same Move items as the card's. */
  moveActions?: CalloutMoveActions;
  /**
   * When true, the dialog is opened over the fullscreen task board (z-[100]), so
   * it and every dialog it spawns (edit, delete, share) must stack above it.
   */
  elevated?: boolean;
  /**
   * The callout is a Tasks board. Its detail dialog then shows the board where
   * other callouts show their responses, under the title, description and
   * framing content. The board-only view and a task's focused dialog are opened
   * from here and stack on top of it; an `initialContributionId` is such a task.
   */
  taskBoard?: boolean;
  memoSigningRestore?: MemoSigningRestoreIntent;
  onMemoSigningRestoreConsumed?: (attemptId: string, focusTarget?: HTMLElement) => void;
};

type CalloutDetailDialogLayerProps = Omit<CalloutDetailDialogConnectorProps, 'taskBoard'> & {
  /** Set on the callout-level dialog of a Tasks board: the board replaces the responses grid. */
  taskBoardView?: {
    onOpenTask: (contributionId: string) => void;
    /** `launcher` is the control that opened it, so focus can return there on close. */
    onOpenBoardView: (launcher: HTMLElement) => void;
  };
};

function ContributionsSlot({
  callout,
  responses,
  loading,
  onContributionClick,
  onContributionCreated,
  onOpenMemoSignedCopies,
}: {
  callout: CalloutDetailsModelExtended;
  responses: ResponseCardFragment[];
  loading: boolean;
  onContributionClick?: (id: string, entityId?: string) => void;
  onContributionCreated?: () => void;
  onOpenMemoSignedCopies?: (memoId: string) => void;
}) {
  const { i18n } = useTranslation('crd-space');
  const locale = resolveDateFnsLocale(i18n.language);
  const contributionType = getCalloutContributionType(callout);
  const { canCreateContribution } = useCalloutCollaborationPermissions({
    callout,
    contributionType: contributionType ?? CalloutContributionType.Post,
  });

  // Visibility follows MUI: presence of `allowedTypes` (i.e. `contributionType`)
  // is what marks the callout as collecting contributions. `enabled: false`
  // (turning both Members/Admins switches off) is a soft-disable — existing
  // contributions stay visible and the section header is still there; only the
  // Add tile is suppressed via `canCreateContribution`.
  if (!contributionType) {
    return null;
  }

  const mapped = responses.map(response => mapResponseToCardData(response, locale));

  const defaults = callout.contributionDefaults;
  const trailingSlot = canCreateContribution ? (
    contributionType === CalloutContributionType.Whiteboard ? (
      <WhiteboardContributionAddConnector
        calloutId={callout.id}
        spaceId={callout.calloutsSetId}
        defaultDisplayName={defaults?.defaultDisplayName}
        onCreated={onContributionCreated}
      />
    ) : contributionType === CalloutContributionType.Memo ? (
      <MemoContributionAddConnector
        calloutId={callout.id}
        spaceId={callout.calloutsSetId}
        defaultDisplayName={defaults?.defaultDisplayName}
        onCreated={onContributionCreated}
      />
    ) : contributionType === CalloutContributionType.Post ? (
      <PostContributionAddConnector
        calloutId={callout.id}
        defaultDisplayName={defaults?.defaultDisplayName}
        defaultDescription={defaults?.postDescription}
        onCreated={onContributionCreated}
      />
    ) : contributionType === CalloutContributionType.CollaboraDocument ? (
      <DocumentContributionAddConnector
        calloutId={callout.id}
        spaceId={callout.calloutsSetId}
        onCreated={onContributionCreated}
      />
    ) : null
  ) : null;

  // Link contributions render as a list (not a card grid), with inline add + edit / delete
  // affordances gated by per-link authorization.
  if (contributionType === CalloutContributionType.Link) {
    return (
      <div>
        {!loading && (
          <LinkContributionListSlot
            calloutId={callout.id}
            contributions={mapped}
            canCreateContribution={canCreateContribution}
            onContributionCreated={onContributionCreated}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      {!loading && (
        <ContributionGridConnector
          contributions={mapped}
          onContributionClick={onContributionClick}
          onOpenMemoSignedCopies={onOpenMemoSignedCopies}
          trailingSlot={trailingSlot}
        />
      )}
    </div>
  );
}

function LinkContributionListSlot({
  calloutId,
  contributions,
  canCreateContribution,
  onContributionCreated,
}: {
  calloutId: string;
  contributions: ContributionCardData[];
  canCreateContribution: boolean;
  onContributionCreated?: () => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<
    | {
        contributionId: string;
        url: string;
        displayName: string;
        description?: string;
        canDelete: boolean;
        intent: 'edit' | 'delete';
      }
    | undefined
  >(undefined);

  const links = contributions.map(mapContributionToLinkItem);

  const openTarget = (contributionId: string, intent: 'edit' | 'delete') => {
    const c = contributions.find(item => item.id === contributionId);
    if (!c || !c.linkId) return;
    setEditTarget({
      contributionId: c.id,
      url: c.linkUrl ?? '',
      displayName: c.title,
      description: c.linkDescription,
      canDelete: Boolean(c.canDeleteLink),
      intent,
    });
  };

  return (
    <>
      <ContributionLinkList
        links={links}
        canAdd={canCreateContribution}
        onAdd={() => setAddOpen(true)}
        onEdit={id => openTarget(id, 'edit')}
        onDelete={id => openTarget(id, 'delete')}
      />
      {canCreateContribution && (
        <LinkContributionAddConnector
          calloutId={calloutId}
          inlineTrigger={true}
          open={addOpen}
          onOpenChange={setAddOpen}
          onCreated={onContributionCreated}
        />
      )}
      <LinkContributionEditConnector
        calloutId={calloutId}
        target={editTarget}
        canDelete={editTarget?.canDelete}
        onClose={() => setEditTarget(undefined)}
      />
    </>
  );
}

export function CalloutDetailDialogConnector({ taskBoard = false, ...props }: CalloutDetailDialogConnectorProps) {
  const { open, callout, initialContributionId, initialPostId } = props;
  const [boardViewOpen, setBoardViewOpen] = useState(false);
  // The task shown in its focused dialog on top (seeded from a deep-linked
  // contribution, then driven by clicks in the board).
  const [focusedTaskId, setFocusedTaskId] = useState<string | undefined>();

  // Seeded after mount rather than as initial state: the task dialog has to
  // mount after the callout dialog beneath it. Mounted in the same pass, the
  // callout dialog would hide the task dialog from assistive technology.
  useEffect(() => {
    if (taskBoard && initialContributionId) setFocusedTaskId(initialContributionId);
  }, [taskBoard, initialContributionId]);

  // The layers on top belong to one opening of the callout dialog: a later
  // opening must start from the callout, not from a leftover board view or task.
  useEffect(() => {
    if (open) return;
    setBoardViewOpen(false);
    setFocusedTaskId(undefined);
  }, [open]);

  // Same as the feed card's fullscreen control: the board-only view opens in
  // browser fullscreen, which must be requested inside the click gesture.
  const boardViewLauncherRef = useRef<HTMLElement | null>(null);
  const openBoardView = (launcher: HTMLElement) => {
    boardViewLauncherRef.current = launcher;
    const request = document.documentElement.requestFullscreen?.();
    if (request) request.catch(() => {});
    setBoardViewOpen(true);
  };

  return (
    <>
      <CalloutDetailDialogLayer
        {...props}
        // On a board a contribution is a task: it opens in its own focused
        // dialog below, not as a selection inside this one.
        initialContributionId={taskBoard ? undefined : initialContributionId}
        initialPostId={taskBoard ? undefined : initialPostId}
        taskBoardView={taskBoard ? { onOpenTask: setFocusedTaskId, onOpenBoardView: openBoardView } : undefined}
      />
      {taskBoard && open && boardViewOpen && (
        <TaskBoardDialog
          calloutId={callout.id}
          title={callout.framing.profile.displayName}
          open={true}
          onOpenChange={setBoardViewOpen}
          onOpenTask={setFocusedTaskId}
          // The board-only view has no trigger, so focus would drop to the page
          // body on close: send it back to the control that opened it.
          onCloseAutoFocus={event => {
            event.preventDefault();
            boardViewLauncherRef.current?.focus();
          }}
        />
      )}
      {taskBoard && open && focusedTaskId && (
        <CalloutDetailDialogLayer
          open={true}
          onOpenChange={next => {
            if (!next) setFocusedTaskId(undefined);
          }}
          callout={callout}
          initialContributionId={focusedTaskId}
          initialPostId={focusedTaskId === initialContributionId ? initialPostId : undefined}
          elevated={true}
        />
      )}
    </>
  );
}

function CalloutDetailDialogLayer({
  open,
  onOpenChange,
  callout,
  initialContributionId,
  initialMemoId,
  initialPostId,
  initialMediaGalleryIndex,
  moveActions,
  elevated = false,
  taskBoardView,
  memoSigningRestore,
  onMemoSigningRestoreConsumed,
}: CalloutDetailDialogLayerProps) {
  const { t, i18n } = useTranslation('crd-space');
  // Every opener (feed card, callout URL, Post Index) renders this connector,
  // so the browser tab follows the open callout here.
  useDialogTitle(callout.framing.profile.displayName, open);
  // Over the fullscreen board (z-[100]) the detail dialog sits at z-[110], and
  // any dialog it spawns (edit, delete, share) at z-[120] so it clears both.
  const elevatedDialog = elevated ? { overlayClassName: 'z-[110]', contentClassName: 'z-[110]' } : {};
  const elevatedNested = elevated ? { overlayClassName: 'z-[120]', contentClassName: 'z-[120]' } : {};
  const [hasUnsavedComment, setHasUnsavedComment] = useState(false);
  // The feed keeps this connector mounted while its dialog is closed, so discarding remounts the comments to clear them.
  const [discardCount, setDiscardCount] = useState(0);
  const { handleOpenChange, requestClose, guardElement } = useDialogCloseGuard({
    isDirty: hasUnsavedComment,
    onClose: () => {
      if (hasUnsavedComment) setDiscardCount(count => count + 1);
      onOpenChange(false);
    },
    ...elevatedNested,
  });
  // A task's focused dialog has no trigger, so focus would drop to the page
  // body on close: send it back to where it was when the dialog opened — the
  // task that was clicked, or the dialog beneath when nothing was (a deep link).
  const openerRef = useRef<HTMLElement | null>(null);
  const restoreFocusToOpener = elevated
    ? {
        onOpenAutoFocus: () => {
          openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        },
        onCloseAutoFocus: (event: Event) => {
          if (!openerRef.current?.isConnected) return;
          event.preventDefault();
          openerRef.current.focus();
        },
      }
    : {};
  const contributionType = getCalloutContributionType(callout);
  const initialIsMemo = contributionType === CalloutContributionType.Memo;
  const initialIsPost = contributionType === CalloutContributionType.Post;
  const initialIsWhiteboard = contributionType === CalloutContributionType.Whiteboard;
  const initialIsDocument = open && contributionType === CalloutContributionType.CollaboraDocument;

  const onMessageContributor = useMessageContributor();
  const [whiteboardContributionId, setWhiteboardContributionId] = useState<string | undefined>(
    initialIsWhiteboard ? initialContributionId : undefined
  );
  const [documentContributionId, setDocumentContributionId] = useState<string | undefined>(
    initialIsDocument ? initialContributionId : undefined
  );
  const [documentEditorOpen, setDocumentEditorOpen] = useState(initialIsDocument && Boolean(initialContributionId));
  const [memoContributionId, setMemoContributionId] = useState<string | undefined>(
    initialIsMemo ? initialContributionId : undefined
  );
  const [memoId, setMemoId] = useState<string | undefined>(initialMemoId);
  const [postContributionId, setPostContributionId] = useState<string | undefined>(
    initialIsPost ? initialContributionId : undefined
  );
  const [postId, setPostId] = useState<string | undefined>(initialPostId);
  // Whiteboard preview / editor flow (MUI parity): selecting a whiteboard
  // contribution swaps the grid for an inline preview thumbnail; the
  // collaborative editor only opens when the user clicks the preview.
  const [whiteboardEditorOpen, setWhiteboardEditorOpen] = useState(false);
  // Post-edit dialog opens on top of the inline preview when the user clicks the
  // edit pencil. Clicking a contribution card no longer opens the edit form
  // directly — it selects the post and the connector renders the read-only
  // preview inside the dialog body (MUI parity).
  const [postEditOpen, setPostEditOpen] = useState(false);
  const [framingMemoOpen, setFramingMemoOpen] = useState(false);
  const [refreshAfterSigningAttemptId, setRefreshAfterSigningAttemptId] = useState<string>();
  const [signedCopiesMemoId, setSignedCopiesMemoId] = useState<string>();
  const [framingCollaboraOpen, setFramingCollaboraOpen] = useState(false);
  const [framingWhiteboardSigningReturn, setFramingWhiteboardSigningReturn] = useState<string>();
  const [shareOpen, setShareOpen] = useState(false);
  // Trash icon in the contribution-preview title bar → confirmation → delete
  // mutation (Golden Rule #9: the icon only stages the id, never mutates).
  const [confirmDeleteContribution, setConfirmDeleteContribution] = useState<
    { id: string; title: string; kind: 'post' | 'whiteboard' | 'document' } | undefined
  >(undefined);
  const [deletingContribution, setDeletingContribution] = useState(false);
  const notify = useNotification();
  const handleError = useApolloErrorHandler();
  // A failure that carries no Apollo error gets the generic message.
  const { t: tCore } = useTranslation();
  // A failed delete reports one message with the server's reason (see handleDeleteContributionConfirm's catch).
  const [deleteContribution] = useCalloutDeletePostMutation();
  const consumedSigningRestore = useRef<string | undefined>(undefined);
  const [restoringAttemptId, setRestoringAttemptId] = useState<string>();
  // The open whiteboard or Collabora editor's report of its mounted content, kept while it is open: a signing return settles on it whether
  // the editor mounted before or after the result was known (spec 027 FR-045).
  const [mountedEditor, setMountedEditor] = useState<{ content?: HTMLElement }>();
  const reportEditorMounted = (content?: HTMLElement) => setMountedEditor({ content });

  const restoreContributionId =
    memoSigningRestore?.kind === 'contribution' ? memoSigningRestore.contributionId : undefined;

  // The dialog reads the selected post's responses. A board already carries its typed tasks.
  const post = useCachedPost(callout.id);
  const boardTasks = post?.contentKind === 'task_board' ? (post.content as TaskBoardContent | null)?.tasks : undefined;
  const hasContributionType = Boolean(getCalloutContributionType(callout));
  const readsResponses = open && hasContributionType && !boardTasks && !taskBoardView;
  const treeWindow = usePostResponses(readsResponses ? callout.calloutsSetId : undefined, callout.id);
  const windowLoading = readsResponses && !treeWindow.responses && !treeWindow.notServed;
  const responses = boardTasks ?? treeWindow.responses ?? [];
  const restoreResponse = responses.find(response => response.id === restoreContributionId);

  const handleFramingMemoClose = () => {
    setFramingMemoOpen(false);
    setRefreshAfterSigningAttemptId(undefined);
  };

  // Sync when the parent passes a new initial contribution ID (e.g. feed thumbnail click)
  useEffect(() => {
    if (!open || !initialContributionId) return;
    if (contributionType === CalloutContributionType.Memo) {
      setMemoContributionId(initialContributionId);
      setMemoId(initialMemoId);
    } else if (contributionType === CalloutContributionType.Post) {
      setPostContributionId(initialContributionId);
      setPostId(initialPostId);
    } else if (contributionType === CalloutContributionType.Whiteboard) {
      // Deep-linked whiteboard contributions open the editor immediately —
      // MUI parity (`openContributionDialogOnLoad`). The inline preview slot
      // becomes visible after the user closes the editor.
      setWhiteboardContributionId(initialContributionId);
      setWhiteboardEditorOpen(true);
    } else if (contributionType === CalloutContributionType.CollaboraDocument) {
      // Document responses open their editor directly on load too — same
      // pattern as Whiteboard (spec FR-012).
      setDocumentContributionId(initialContributionId);
      setDocumentEditorOpen(true);
    }
    // Other contribution types (Link) don't have a dedicated overlay; the
    // grid card itself owns the navigation.
  }, [open, initialContributionId, initialMemoId, initialPostId, contributionType]);

  useEffect(() => {
    if (!open || !memoSigningRestore || consumedSigningRestore.current === memoSigningRestore.attemptId) return;

    if (memoSigningRestore.calloutId !== callout.id) {
      consumedSigningRestore.current = memoSigningRestore.attemptId;
      onMemoSigningRestoreConsumed?.(memoSigningRestore.attemptId);
      return;
    }

    const { attemptId, documentId, documentKind } = memoSigningRestore;
    const refresh = memoSigningRestore.refreshMemo ? attemptId : undefined;
    if (memoSigningRestore.kind === 'framing') {
      consumedSigningRestore.current = attemptId;
      const framingDocumentId = {
        memo: callout.framing.memo?.id,
        whiteboard: callout.framing.whiteboard?.id,
        collabora: callout.framing.collaboraDocument?.id,
      }[documentKind];
      if (framingDocumentId !== documentId) {
        onMemoSigningRestoreConsumed?.(attemptId);
        return;
      }
      setRefreshAfterSigningAttemptId(refresh);
      if (documentKind === 'memo') {
        setRestoringAttemptId(attemptId);
        setFramingMemoOpen(true);
        return;
      }
      // A whiteboard or Collabora editor reopens on the return and settles it once mounted, so the result opens above it.
      if (documentKind === 'whiteboard') setFramingWhiteboardSigningReturn(attemptId);
      else setFramingCollaboraOpen(true);
      setRestoringAttemptId(attemptId);
      return;
    }

    const restoredType = {
      memo: CalloutContributionType.Memo,
      whiteboard: CalloutContributionType.Whiteboard,
      collabora: CalloutContributionType.CollaboraDocument,
    }[documentKind];
    if (contributionType !== restoredType || initialContributionId !== memoSigningRestore.contributionId) {
      consumedSigningRestore.current = attemptId;
      onMemoSigningRestoreConsumed?.(attemptId);
      return;
    }
    if (documentKind !== 'memo') {
      // The deep-linked response's editor opens with the initial-contribution effect above; the result settles once its read
      // has, so the result dialog opens above the editor (spec 027 FR-045).
      consumedSigningRestore.current = attemptId;
      setRefreshAfterSigningAttemptId(refresh);
      setRestoringAttemptId(attemptId);
      return;
    }
    if (windowLoading) return;

    consumedSigningRestore.current = attemptId;
    const restoredMemoId = documentOf(restoreResponse)?.id;
    if (!restoreResponse || restoredMemoId !== documentId) {
      onMemoSigningRestoreConsumed?.(attemptId);
      return;
    }

    setRestoringAttemptId(attemptId);
    setMemoContributionId(restoreResponse.id);
    setMemoId(restoredMemoId);
    setRefreshAfterSigningAttemptId(refresh);
  }, [
    callout.id,
    callout.framing.memo?.id,
    callout.framing.whiteboard?.id,
    callout.framing.collaboraDocument?.id,
    contributionType,
    initialContributionId,
    memoSigningRestore,
    onMemoSigningRestoreConsumed,
    open,
    restoreResponse,
    windowLoading,
  ]);

  const handleRestoredEditorMounted = (focusTarget?: HTMLElement) => {
    if (!restoringAttemptId) return;
    onMemoSigningRestoreConsumed?.(restoringAttemptId, focusTarget);
    setRestoringAttemptId(undefined);
  };

  useEffect(() => {
    // A report whose editor has since closed (its content left the page) waits for the reopened editor's report.
    if (!restoringAttemptId || !mountedEditor || (mountedEditor.content && !mountedEditor.content.isConnected)) return;
    onMemoSigningRestoreConsumed?.(restoringAttemptId, mountedEditor.content);
    setRestoringAttemptId(undefined);
  }, [mountedEditor, onMemoSigningRestoreConsumed, restoringAttemptId]);

  // Reset per-contribution state whenever the dialog closes so reopening
  // starts from the fresh initial values rather than stale selections from
  // the previous session.
  useEffect(() => {
    if (open) return;
    // A closed dialog has no editor left to mount: the signing result no longer waits for one.
    handleRestoredEditorMounted();
    setMountedEditor(undefined);
    setWhiteboardContributionId(initialIsWhiteboard ? initialContributionId : undefined);
    setDocumentContributionId(initialIsDocument ? initialContributionId : undefined);
    setMemoContributionId(initialIsMemo ? initialContributionId : undefined);
    setMemoId(initialMemoId);
    setPostContributionId(initialIsPost ? initialContributionId : undefined);
    setPostId(initialPostId);
    setWhiteboardEditorOpen(false);
    setDocumentEditorOpen(false);
    setPostEditOpen(false);
    setSignedCopiesMemoId(undefined);
    setRefreshAfterSigningAttemptId(undefined);
    setFramingWhiteboardSigningReturn(undefined);
  }, [
    open,
    initialContributionId,
    initialIsDocument,
    initialIsMemo,
    initialIsPost,
    initialIsWhiteboard,
    initialMemoId,
    initialPostId,
  ]);

  const hasPoll = callout.framing.type === CalloutFramingType.Poll;
  const pollSlot = hasPoll ? <CalloutPollConnector callout={callout} /> : undefined;

  const hasFormFraming = callout.framing.type === CalloutFramingType.Form && !!callout.framing.form;
  const formFramingSlot = hasFormFraming ? <CalloutFramingFormConnector callout={callout} /> : undefined;

  const hasWhiteboardFraming = callout.framing.type === CalloutFramingType.Whiteboard && !!callout.framing.whiteboard;
  const whiteboardFramingSlot = hasWhiteboardFraming ? (
    <WhiteboardFramingConnector
      callout={callout}
      signingReturn={framingWhiteboardSigningReturn}
      onEditorMounted={reportEditorMounted}
    />
  ) : undefined;

  const hasMemoFraming = callout.framing.type === CalloutFramingType.Memo && !!callout.framing.memo;
  const memoFramingSlot = hasMemoFraming ? (
    <MemoFramingConnector
      callout={callout}
      onOpen={() => setFramingMemoOpen(true)}
      onOpenSignedCopies={setSignedCopiesMemoId}
    />
  ) : undefined;
  const framingMemoId = callout.framing.memo?.id;

  const hasMediaGalleryFraming =
    callout.framing.type === CalloutFramingType.MediaGallery && !!callout.framing.mediaGallery;
  // MUI parity (CalloutFramingMediaGallery): when the user has Update on the callout
  // the connector owns the file picker + upload mutation directly — clicking
  // "Add images" goes straight to the OS file picker, not through the edit dialog.
  const canEditMediaGallery = callout.authorization?.myPrivileges?.includes(AuthorizationPrivilege.Update) ?? false;
  const mediaGalleryFramingSlot = hasMediaGalleryFraming ? (
    <MediaGalleryFramingConnector
      callout={callout}
      initialIndex={initialMediaGalleryIndex}
      canEdit={canEditMediaGallery}
    />
  ) : undefined;

  const hasCollaboraFraming =
    callout.framing.type === CalloutFramingType.CollaboraDocument && !!callout.framing.collaboraDocument;
  const collaboraFramingSlot = hasCollaboraFraming ? (
    <CollaboraFramingConnector callout={callout} onOpen={() => setFramingCollaboraOpen(true)} />
  ) : undefined;
  const framingCollaboraDocument = callout.framing.collaboraDocument;
  const framingCollaboraTitle = framingCollaboraDocument?.profile?.displayName ?? callout.framing.profile.displayName;
  // Editor-header pencil: content editors (UPDATE_CONTENT) may rename too, not just UPDATE holders.
  const canRenameFramingDocument = canRenameCollaboraDocument({
    documentPrivileges: framingCollaboraDocument?.authorization?.myPrivileges,
    calloutPrivileges: callout.authorization?.myPrivileges,
    includeContentEditors: true,
  });

  const hasCallToAction = callout.framing.type === CalloutFramingType.Link && !!callout.framing.link;
  const callToActionFramingSlot = hasCallToAction ? <CallToActionFramingConnector callout={callout} /> : undefined;

  // Contributor-collection body (feature 008) — the self-updating cards/map for
  // the active type. Rendered in the detail dialog just like the inline feed card
  // (LazyCalloutItem), so opening the callout shows the collection too.
  const hasContributors = callout.framing.type === CalloutFramingType.Contributors;
  const contributorsFramingSlot = hasContributors ? (
    <ContributorCollectionConnector calloutId={callout.id} />
  ) : undefined;

  // Spaces-collection body (feature 013) — the host space's subspaces as cards.
  // Rendered in the detail dialog just like the inline feed card (LazyCalloutItem).
  const hasSpaces = callout.framing.type === CalloutFramingType.Spaces;
  const spacesFramingSlot = hasSpaces ? (
    <SpaceCollectionConnector
      calloutId={callout.id}
      cardVariant={cardVariantFromServer(callout.settings.framing.spaces?.cardVariant)}
      selectionMode={callout.settings.framing.selection?.mode}
    />
  ) : undefined;

  // Omit the slot entirely when the callout has no reactions summary (the server
  // module may not be deployed), or when commenting is turned off for the callout —
  // reactions share the comments switch, and an omitted slot also drops the bordered
  // section that hosts them. The framing-level flag is read here rather than from the
  // dialog's `commentsEnabled` prop, which swaps to the contribution-level switch while
  // a post contribution is selected and would gate callout reactions on the wrong toggle.
  const reactionsSlot =
    callout.reactionsSummary == null || !callout.settings.framing.commentsEnabled ? undefined : (
      <CalloutReactionsConnector
        calloutId={callout.id}
        reactionsSummary={callout.reactionsSummary}
        canReact={callout.canReact}
        isPublished={!callout.draft}
      />
    );

  const handleContributionClick = (contributionId: string, clickedEntityId?: string) => {
    if (contributionType === CalloutContributionType.Memo) {
      setMemoContributionId(contributionId);
      setMemoId(clickedEntityId);
    } else if (contributionType === CalloutContributionType.Post) {
      setPostContributionId(contributionId);
      setPostId(clickedEntityId);
    } else if (contributionType === CalloutContributionType.Whiteboard) {
      // MUI parity (`CalloutContributionPreview` with `openContributionDialogOnLoad`):
      // clicking a whiteboard card jumps the user straight into the collaborative
      // editor. The inline preview then becomes visible underneath when the user
      // closes the editor (since `whiteboardContributionId` stays set).
      setWhiteboardContributionId(contributionId);
      setWhiteboardEditorOpen(true);
    } else if (contributionType === CalloutContributionType.CollaboraDocument) {
      // Document responses open their editor directly on click, same as Whiteboard (FR-012).
      setDocumentContributionId(contributionId);
      setDocumentEditorOpen(true);
    }
  };

  // See `ContributionsSlot` above for why `enabled` is intentionally NOT in this gate.
  const contributionsSlot = taskBoardView ? (
    <TaskBoardConnector calloutId={callout.id} onOpenTask={taskBoardView.onOpenTask} fallback={null} />
  ) : !hasContributionType ? undefined : treeWindow.notServed ? (
    // The space tree (the post's responses) is not served yet: the responses say so in place.
    <p className="text-body text-muted-foreground py-6 text-center">{t('tabs.unavailable')}</p>
  ) : (
    <ContributionsSlot
      callout={callout}
      responses={responses}
      loading={windowLoading}
      onContributionClick={handleContributionClick}
      onOpenMemoSignedCopies={setSignedCopiesMemoId}
    />
  );
  const contributionsCount = post?.responseCount ?? responses.length;
  // A board's responses are tasks: head them as the feed does, count included.
  const contributionsTitle = taskBoardView ? t('callout.tasksHeader', { count: contributionsCount }) : undefined;
  const contributionsActionSlot = taskBoardView ? (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="text-muted-foreground hover:text-foreground hover:bg-muted rounded-full"
      aria-label={t('callout.fullscreen')}
      title={t('callout.fullscreen')}
      onClick={event => taskBoardView.onOpenBoardView(event.currentTarget)}
    >
      <Maximize className="size-5" aria-hidden="true" />
    </Button>
  ) : undefined;

  // Inline preview of the selected post contribution — mirrors the MUI flow
  // where clicking a post card swaps the contributions grid for a read-only
  // preview of the chosen post (`CalloutContributionPreview` + `CalloutContributionPreviewPost`).
  // One response renders from the post's window (021 FR-009).
  const selectedPost =
    contributionType === CalloutContributionType.Post
      ? responses.find(response => response.id === postContributionId)
      : undefined;
  const loadingPostContribution = windowLoading;
  const selectedPostUrl = selectedPost?.url ?? undefined;
  const canEditSelectedPost = selectedPost?.can.update ?? false;
  const canDeleteSelectedPost = selectedPost?.can.delete ?? false;

  // Whiteboard contribution data — drives the inline preview (header + thumbnail
  // + click-to-open overlay). MUI parity: clicking a whiteboard card surfaces
  // this preview first; the full collaborative editor only mounts when the user
  // clicks through. The preview uses the existing response window.
  const selectedWhiteboard =
    contributionType === CalloutContributionType.Whiteboard
      ? responses.find(response => response.id === whiteboardContributionId)
      : undefined;
  const loadingWhiteboardContribution = windowLoading;
  const canEditSelectedWhiteboard = selectedWhiteboard?.can.update ?? false;
  const canDeleteSelectedWhiteboard = selectedWhiteboard?.can.delete ?? false;

  const handleDeleteContributionConfirm = async () => {
    if (!confirmDeleteContribution) return;
    setDeletingContribution(true);
    try {
      await deleteContribution({
        variables: { id: confirmDeleteContribution.id },
        awaitRefetchQueries: true,
        refetchQueries: ['SpaceTree', 'SpacePostResponses', 'PostDetail'],
      });
      // Clear the inline preview/editor too — otherwise the grid refreshes without the
      // contribution but the preview keeps rendering its cached snapshot.
      if (confirmDeleteContribution.kind === 'post') {
        setPostContributionId(undefined);
        setPostId(undefined);
        // On a Tasks board the dialog is a focused single-task view layered over
        // the board (not a contributions grid). Clearing the selection alone would
        // flip it back to the full "post with responses" grid on top of the board;
        // close the dialog instead. Non-board callouts keep the grid fallback.
        if (elevated) {
          onOpenChange(false);
        }
      } else if (confirmDeleteContribution.kind === 'whiteboard') {
        setWhiteboardEditorOpen(false);
        setWhiteboardContributionId(undefined);
      } else {
        setDocumentEditorOpen(false);
        setDocumentContributionId(undefined);
      }
      setConfirmDeleteContribution(undefined);
    } catch (err) {
      logError(new Error('Contribution delete failed', { cause: err as Error }));
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has
      // no global error link.
      if (err instanceof ApolloError) handleError(err);
      else notify(tCore('apollo.errors.generic'), 'error');
    } finally {
      setDeletingContribution(false);
    }
  };

  const deleteContributionDialog = (
    <ConfirmationDialog
      open={confirmDeleteContribution !== undefined}
      onOpenChange={isOpen => !isOpen && setConfirmDeleteContribution(undefined)}
      // Over a task board the focused post is a task, so name the delete prompt
      // accordingly; the description/confirm stay generic (shared with posts).
      title={elevated ? t('deleteTask.title') : t('deleteContribution.title')}
      description={t('deleteContribution.description', { title: confirmDeleteContribution?.title ?? '' })}
      confirmLabel={t('deleteContribution.confirm')}
      cancelLabel={t('dialogs.cancel')}
      onConfirm={handleDeleteContributionConfirm}
      variant="destructive"
      loading={deletingContribution}
      {...elevatedNested}
    />
  );

  const selectedWhiteboardContributionSlot =
    whiteboardContributionId && contributionType === CalloutContributionType.Whiteboard ? (
      <CalloutWhiteboardContributionPreview
        loading={loadingWhiteboardContribution && !selectedWhiteboard}
        whiteboard={{
          id: documentOf(selectedWhiteboard)?.id ?? whiteboardContributionId,
          title: selectedWhiteboard?.about.displayName ?? '',
          author: actorAuthor(selectedWhiteboard?.author),
          timestamp: formatRelativeFromNow(selectedWhiteboard?.createdAt, resolveDateFnsLocale(i18n.language)),
          previewUrl: documentOf(selectedWhiteboard)?.preview?.url,
        }}
        onOpen={() => setWhiteboardEditorOpen(true)}
        onEdit={canEditSelectedWhiteboard ? () => setWhiteboardEditorOpen(true) : undefined}
        onDelete={
          canDeleteSelectedWhiteboard
            ? () =>
                setConfirmDeleteContribution({
                  id: whiteboardContributionId,
                  title: selectedWhiteboard?.about.displayName ?? '',
                  kind: 'whiteboard',
                })
            : undefined
        }
        onClose={() => setWhiteboardContributionId(undefined)}
        shareSlot={
          selectedWhiteboard?.url ? (
            <ShareButton
              url={selectedWhiteboard.url}
              tooltip={t('whiteboardPreview.share')}
              dialogTitle={t('whiteboardPreview.share')}
            />
          ) : undefined
        }
      />
    ) : undefined;

  const selectedPostContributionSlot =
    postContributionId && contributionType === CalloutContributionType.Post ? (
      <CalloutPostPreview
        loading={loadingPostContribution && !selectedPost}
        // On a Tasks board (elevated) the task is worked by several assignees, so
        // de-emphasise the single creator: drop the avatar, prefix "Created by".
        deEmphasizeCreator={elevated}
        post={{
          id: selectedPost?.id ?? postContributionId,
          title: selectedPost?.about.displayName ?? '',
          author: actorAuthor(selectedPost?.author),
          // Match MUI's contribution-preview header ("1 hour ago" / "5 minutes ago")
          // — the precise date is shown on the contribution card itself; in the
          // inline preview we want the at-a-glance relative distance.
          timestamp: formatRelativeFromNow(selectedPost?.createdAt, resolveDateFnsLocale(i18n.language)),
          description: selectedPost?.about.description ?? undefined,
          tags: selectedPost?.tags ?? [],
          references: selectedPost?.links.map(link =>
            mapReferenceToStripData({
              id: link.id,
              name: link.title ?? '',
              uri: link.uri,
              description: link.description,
            })
          ),
        }}
        onEdit={canEditSelectedPost ? () => setPostEditOpen(true) : undefined}
        onDelete={
          canDeleteSelectedPost
            ? () =>
                setConfirmDeleteContribution({
                  id: postContributionId,
                  title: selectedPost?.about.displayName ?? '',
                  kind: 'post',
                })
            : undefined
        }
        onClose={() => {
          // In focused mode the preview IS the dialog (no grid to fall back to),
          // so its close control closes the whole dialog.
          if (elevated) {
            requestClose();
            return;
          }
          setPostContributionId(undefined);
          setPostId(undefined);
        }}
        shareSlot={
          selectedPostUrl ? (
            <ShareButton
              url={selectedPostUrl}
              tooltip={t('postPreview.share')}
              dialogTitle={t('postPreview.share')}
              // Over the fullscreen board the share dialog must clear the board.
              dialogClassName={elevated ? 'z-[120]' : undefined}
              overlayClassName={elevated ? 'z-[120]' : undefined}
            />
          ) : undefined
        }
      />
    ) : undefined;

  // Single slot consumed by `CalloutDetailDialog` — either the post preview or
  // the whiteboard preview, never both (the contribution-type strip is uniform
  // per callout, so only one of these is set at a time).
  const selectedContributionSlot = selectedWhiteboardContributionSlot ?? selectedPostContributionSlot;

  const whiteboardOverlay =
    whiteboardEditorOpen && whiteboardContributionId ? (
      <WhiteboardContributionConnector
        open={true}
        calloutId={callout.id}
        contributionId={whiteboardContributionId}
        refreshAfterSigningAttemptId={refreshAfterSigningAttemptId}
        onSettled={reportEditorMounted}
        // Returning from the editor lands on the inline preview, not the grid —
        // matches the MUI nav pattern. The user closes the preview explicitly
        // (via its X button) to return to the grid.
        onClose={() => {
          handleRestoredEditorMounted();
          setMountedEditor(undefined);
          setWhiteboardEditorOpen(false);
        }}
      />
    ) : null;

  const documentOverlay =
    open && documentEditorOpen && documentContributionId ? (
      <DocumentContributionConnector
        open={true}
        contributionId={documentContributionId}
        calloutId={callout.id}
        refreshAfterSigningAttemptId={refreshAfterSigningAttemptId}
        onSettled={reportEditorMounted}
        onClose={() => {
          handleRestoredEditorMounted();
          setMountedEditor(undefined);
          setDocumentEditorOpen(false);
          setDocumentContributionId(undefined);
        }}
        onDelete={(id, title) => setConfirmDeleteContribution({ id, title, kind: 'document' })}
      />
    ) : null;

  const memoOverlay =
    memoContributionId && memoId ? (
      <MemoContributionConnector
        open={true}
        calloutId={callout.id}
        contributionId={memoContributionId}
        memoId={memoId}
        title={responses.find(response => response.id === memoContributionId)?.about.displayName ?? undefined}
        refreshAfterSigningAttemptId={refreshAfterSigningAttemptId}
        editorMountKey={restoringAttemptId}
        onEditorMounted={handleRestoredEditorMounted}
        onClose={() => {
          setMemoContributionId(undefined);
          setMemoId(undefined);
          setRefreshAfterSigningAttemptId(undefined);
        }}
      />
    ) : null;

  // Fall back to the fetched post's id when the entry point (feed thumbnail
  // click, deep link) didn't plumb `postId` through. The contribution-query
  // resolution above already returns `selectedPost.id`, so the edit overlay
  // can open against it even if the `postId` URL/click state was empty —
  // matches the MUI `CalloutContributionPreviewPost` edit pencil, which
  // never depended on a route param for the post id.
  const resolvedPostId = postId ?? selectedPost?.id;
  const postOverlay =
    postEditOpen && postContributionId && resolvedPostId ? (
      <PostContributionConnector
        open={true}
        calloutId={callout.id}
        calloutsSetId={callout.calloutsSetId}
        contributionId={postContributionId}
        postId={resolvedPostId}
        // Closing the edit dialog returns to the read-only preview — only
        // explicit close on the preview itself clears the selection.
        onClose={() => setPostEditOpen(false)}
        // A saved task must hand the user back to the board. On a board
        // (elevated) this dialog is a single-task layer over the columns, so
        // stopping at the read-only preview would keep covering the very
        // columns the user is trying to get back to. A non-board callout keeps
        // its contributions grid behind the edit dialog, so the preview there
        // is a useful landing spot and stays.
        onUpdated={() => {
          if (elevated) {
            requestClose();
          }
        }}
        // Deleting the post must clear the inline preview too — otherwise the
        // grid refreshes without the post but the preview keeps rendering its
        // cached snapshot, making it look like the deletion failed.
        onDeleted={() => {
          setPostEditOpen(false);
          setPostContributionId(undefined);
          setPostId(undefined);
          // On a board (elevated) the focused-task dialog has no contributions
          // grid behind it — deleting the task via the edit dialog must close it,
          // not fall back to the "post with responses" grid on top of the board.
          if (elevated) {
            onOpenChange(false);
          }
        }}
        isTaskBoard={elevated}
        {...elevatedNested}
      />
    ) : null;

  const framingMemoOverlay =
    framingMemoOpen && framingMemoId ? (
      <CrdMemoDialog
        open={true}
        memoId={framingMemoId}
        fallbackTitle={callout.framing.profile.displayName}
        isContribution={false}
        refreshAfterSigningAttemptId={refreshAfterSigningAttemptId}
        signingOrigin={{ kind: 'framing', calloutId: callout.id }}
        editorMountKey={restoringAttemptId}
        onEditorMounted={handleRestoredEditorMounted}
        onClose={() => handleFramingMemoClose()}
      />
    ) : null;

  const framingCollaboraOverlay = framingCollaboraDocument ? (
    <CollaboraFramingEditorOverlay
      open={framingCollaboraOpen}
      collaboraDocumentId={framingCollaboraDocument.id}
      title={framingCollaboraTitle}
      documentType={toCollaboraPreviewType(framingCollaboraDocument.documentType)}
      canRename={canRenameFramingDocument}
      onClose={() => {
        setMountedEditor(undefined);
        setFramingCollaboraOpen(false);
      }}
      signingOrigin={{ kind: 'framing', calloutId: callout.id }}
      refreshAfterSigningAttemptId={refreshAfterSigningAttemptId}
      onEditorMounted={reportEditorMounted}
    />
  ) : null;

  const handleShareClick = () => setShareOpen(true);
  const settingsSlot = (
    <CalloutSettingsConnector
      callout={callout}
      moveActions={moveActions}
      onShare={handleShareClick}
      isTaskBoard={elevated || Boolean(taskBoardView)}
      onDeleted={() => onOpenChange(false)}
    />
  );

  const shareDialog = (
    <CalloutShareDialog open={shareOpen} onOpenChange={setShareOpen} callout={callout} {...elevatedNested} />
  );
  const signedCopiesDialog =
    open && signedCopiesMemoId ? (
      <MemoSignedCopiesDialogConnector
        open={true}
        memoId={signedCopiesMemoId}
        onOpenChange={historyOpen => !historyOpen && setSignedCopiesMemoId(undefined)}
        {...elevatedNested}
      />
    ) : null;

  // Mirrors MUI: when the admin disables commenting, suppress the comment input but keep
  // existing messages readable. The dialog itself hides the discussion section entirely
  // when commentsEnabled is false AND there are no existing messages.
  //
  // Post-contribution comment-swap (Phase 22 / T155, 2026-05-19): when a post contribution is
  // selected, the bottom comment surface swaps from callout-level to that post's comments.
  // The two surfaces are mutually exclusive — never stacked. Gating switches to
  // `settings.contribution.commentsEnabled` (the *contribution*-level switch, distinct from
  // the framing-level one used for callout comments). The dialog's existing
  // `showDiscussion = commentsEnabled !== false || commentCount > 0` rule handles all three
  // commentsEnabled / messagesCount cases (US12 scenarios 2a / 2b / 2c) without extra branching:
  // - 2a (enabled + any count)  → thread + input shown.
  // - 2b (disabled + count > 0) → thread shown read-only (we pass commentInputSlot={null}).
  // - 2c (disabled + count = 0) → entire section hidden by `showDiscussion`.
  const isPostSelected = Boolean(postContributionId) && contributionType === CalloutContributionType.Post;
  const calloutCommentsEnabled = callout.settings.framing.commentsEnabled;
  const postCommentsEnabled = callout.settings.contribution.commentsEnabled ?? false;
  const activeCommentsEnabled = isPostSelected ? postCommentsEnabled : calloutCommentsEnabled;
  const activeRoomData = isPostSelected ? postCommentRoom(selectedPost) : callout.comments;
  const activeCommentsRoomId = activeRoomData?.id;
  if (!activeCommentsRoomId) {
    return (
      <>
        <CalloutDetailDialog
          open={open}
          onOpenChange={handleOpenChange}
          {...elevatedDialog}
          {...restoreFocusToOpener}
          focusedPost={elevated && isPostSelected}
          editing={postEditOpen}
          callout={{
            ...mapCalloutDetailsToDialogData(callout, t),
            commentCount: undefined,
          }}
          commentsSlot={
            <output className="text-body text-muted-foreground">
              {t(isPostSelected && loadingPostContribution ? 'comments.loading' : 'comments.unavailable')}
            </output>
          }
          commentsEnabled={activeCommentsEnabled}
          pollSlot={pollSlot}
          formFramingSlot={formFramingSlot}
          whiteboardFramingSlot={whiteboardFramingSlot}
          memoFramingSlot={memoFramingSlot}
          mediaGalleryFramingSlot={mediaGalleryFramingSlot}
          collaboraFramingSlot={collaboraFramingSlot}
          callToActionFramingSlot={callToActionFramingSlot}
          contributorsFramingSlot={contributorsFramingSlot}
          spacesFramingSlot={spacesFramingSlot}
          hasContributions={hasContributionType}
          contributionsSlot={contributionsSlot}
          contributionsActionSlot={contributionsActionSlot}
          contributionsTitle={contributionsTitle}
          contributionsCount={contributionsTitle ? undefined : contributionsCount}
          selectedContributionSlot={selectedContributionSlot}
          reactionsSlot={reactionsSlot}
          settingsSlot={settingsSlot}
          onShareClick={handleShareClick}
        />
        {signedCopiesDialog}
        {whiteboardOverlay}
        {documentOverlay}
        {memoOverlay}
        {postOverlay}
        {framingMemoOverlay}
        {framingCollaboraOverlay}
        {shareDialog}
        {deleteContributionDialog}
      </>
    );
  }

  return (
    <>
      <CalloutCommentsConnector
        key={`${activeCommentsRoomId}:${discardCount}`}
        roomId={activeCommentsRoomId}
        roomData={activeRoomData}
        open={open && !postEditOpen && (activeCommentsEnabled || Boolean(activeRoomData?.messagesCount))}
        onMessageContributor={onMessageContributor}
        onUnsavedTextChange={setHasUnsavedComment}
        // In the focused-task dialog on a board (elevated, z-[110]) the comment
        // delete-confirmation would otherwise open behind it and block the UI —
        // lift it to the same nested tier as the dialog's other confirmations.
        confirmOverlayClassName={elevated ? 'z-[120]' : undefined}
        confirmContentClassName={elevated ? 'z-[120]' : undefined}
      >
        {({ thread, commentInput, commentCount }) => (
          <CalloutDetailDialog
            open={open}
            onOpenChange={handleOpenChange}
            {...elevatedDialog}
            {...restoreFocusToOpener}
            focusedPost={elevated && isPostSelected}
            // The post/task edit dialog opens over this one; its comment surface stays
            // out of the way until the user saves or cancels. The comments connector
            // above stays mounted throughout, so the count returns unchanged.
            editing={postEditOpen}
            callout={{
              ...mapCalloutDetailsToDialogData(callout, t),
              commentCount,
            }}
            commentsSlot={thread}
            commentInputSlot={activeCommentsEnabled ? commentInput : null}
            commentsEnabled={activeCommentsEnabled}
            hasContributions={hasContributionType}
            contributionsSlot={contributionsSlot}
            contributionsActionSlot={contributionsActionSlot}
            contributionsTitle={contributionsTitle}
            contributionsCount={contributionsTitle ? undefined : contributionsCount}
            selectedContributionSlot={selectedContributionSlot}
            pollSlot={pollSlot}
            formFramingSlot={formFramingSlot}
            whiteboardFramingSlot={whiteboardFramingSlot}
            memoFramingSlot={memoFramingSlot}
            mediaGalleryFramingSlot={mediaGalleryFramingSlot}
            collaboraFramingSlot={collaboraFramingSlot}
            callToActionFramingSlot={callToActionFramingSlot}
            contributorsFramingSlot={contributorsFramingSlot}
            spacesFramingSlot={spacesFramingSlot}
            reactionsSlot={reactionsSlot}
            settingsSlot={settingsSlot}
            onShareClick={handleShareClick}
          />
        )}
      </CalloutCommentsConnector>
      {guardElement}
      {signedCopiesDialog}
      {whiteboardOverlay}
      {documentOverlay}
      {memoOverlay}
      {postOverlay}
      {framingMemoOverlay}
      {framingCollaboraOverlay}
      {shareDialog}
      {deleteContributionDialog}
    </>
  );
}
