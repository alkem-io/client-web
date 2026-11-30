import type { Editor } from '@tiptap/react';
import { Download, FileSignature, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useContinueMemoSigningMutation, usePrepareMemoSigningMutation } from '@/core/apollo/generated/apollo-hooks';
import { AuthorizationPrivilege, LicenseEntitlementType, SpaceLevel } from '@/core/apollo/generated/graphql-schema';
import {
  useRenameMemoDocumentMutation,
  useUserSecurityAuthenticationMethodsQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useAuthenticationContext } from '@/core/auth/authentication/hooks/useAuthenticationContext';
import { useRegisterFullscreenEditor } from '@/core/ui/fullscreen/FullscreenEditorContext';
import { useFullscreen } from '@/core/ui/fullscreen/useFullscreen';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { CrdFullscreenButton } from '@/crd/components/common/CrdFullscreenButton';
import { Loading } from '@/crd/components/common/Loading';
import { ShareButton } from '@/crd/components/common/ShareButton';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { MemoCollabFooter } from '@/crd/components/memo/MemoCollabFooter';
import { MemoDisplayName } from '@/crd/components/memo/MemoDisplayName';
import { MemoEditorShell } from '@/crd/components/memo/MemoEditorShell';
import { MemoSigningDialog } from '@/crd/components/memo/MemoSigningDialog';
import { CollaborativeMarkdownEditor } from '@/crd/forms/markdown/CollaborativeMarkdownEditor';
import type { CollabProviderLike, YDocLike } from '@/crd/forms/markdown/collabProviderTypes';
import { htmlToMarkdown } from '@/crd/forms/markdown/markdownConverter';
import { useMediaQuery } from '@/crd/hooks/useMediaQuery';
import { Button } from '@/crd/primitives/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/crd/primitives/tooltip';
import useMemoManager from '@/domain/collaboration/memo/MemoManager/useMemoManager';
import { useDocumentCollaborationMetadata } from '@/domain/collaboration/realTimeCollaboration/CollaborationSettings/useDocumentCollaborationMetadata';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { useSpace } from '@/domain/space/context/useSpace';
import { useSubSpace } from '@/domain/space/hooks/useSubSpace';
import { withCloseFinalizing } from '@/main/crdPages/closeFinalizing';
import { useNativeMarkdownUpload } from '@/main/crdPages/markdown/useNativeMarkdownUpload';
import { MemoSignedCopiesDialogConnector } from '@/main/crdPages/memo/MemoSignedCopiesDialogConnector';
import { mapMemoFooterProps } from '@/main/crdPages/memo/memoFooterMapper';
import { rememberEditedMemoMarkdown } from '@/main/crdPages/memo/memoPreview';
import { useCrdMemoProvider } from '@/main/crdPages/memo/useCrdMemoProvider';
import { useMemoPdfDownload } from '@/main/crdPages/memo/useMemoPdfDownload';
import { useMemoSigningFlow } from '@/main/crdPages/memo/useMemoSigningFlow';
import { CrdCollaborationSettings } from '@/main/crdPages/whiteboard/CrdCollaborationSettings';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import type { MemoSigningOrigin } from '@/main/ui/layout/memoSigningReturnStorage';

type CrdMemoDialogProps = {
  open: boolean;
  memoId: string;
  onClose: () => void;
  /** True when this is a memo contribution (deletable), false for framing */
  isContribution?: boolean;
  onDelete?: () => Promise<void> | void;
  signingOrigin?: Pick<MemoSigningOrigin, 'kind' | 'calloutId' | 'contributionId'>;
  refreshAfterSigningAttemptId?: string;
  editorMountKey?: string;
  onEditorMounted?: (focusTarget: HTMLElement) => void;
};

/** Keeps the memo's cards showing what this editor left, until the collab-written preview file is read again. */
export const updateMemoPreviewOnClose = async (
  editor: Pick<Editor, 'getHTML'> | null,
  documentId: string,
  hadLocalEdits = true
): Promise<void> => {
  if (!editor || !hadLocalEdits) return;
  rememberEditedMemoMarkdown(documentId, await htmlToMarkdown(editor.getHTML()));
};

export const canStartMemoSigning = (
  canSign: boolean,
  entitlements: LicenseEntitlementType[],
  oidcProviders: readonly string[] | null | undefined,
  authenticationMethodsReady: boolean
) =>
  authenticationMethodsReady &&
  canSign &&
  entitlements.includes(LicenseEntitlementType.SpaceFlagMemoSigning) &&
  oidcProviders?.includes('cleverbase') === true;

export function CrdMemoDialog({
  open,
  memoId,
  onClose,
  isContribution = false,
  onDelete,
  signingOrigin,
  refreshAfterSigningAttemptId,
  editorMountKey,
  onEditorMounted,
}: CrdMemoDialogProps) {
  const { t } = useTranslation('crd-space');
  const { t: tCommon } = useTranslation('crd-common');
  useRegisterFullscreenEditor(open);
  const notify = useNotification();
  const { memo, loading, refreshMemo } = useMemoManager({ id: memoId });
  const updatePolicy = useDocumentCollaborationMetadata(open ? memoId : undefined)?.updatePolicy;
  const editorRef = useRef<Editor | null>(null);
  const { isAuthenticated } = useAuthenticationContext();
  const { loading: currentUserLoading, userModel } = useCurrentUserContext();
  const {
    data: authenticationMethodsData,
    loading: authenticationMethodsLoading,
    error: authenticationMethodsError,
  } = useUserSecurityAuthenticationMethodsQuery({ skip: !isAuthenticated });
  const { spaceLevel = SpaceLevel.L0 } = useUrlResolver();
  const { space, entitlements } = useSpace();
  const { subspace } = useSubSpace();
  const myMembershipStatus =
    spaceLevel === SpaceLevel.L0
      ? space.about.membership?.myMembershipStatus
      : subspace.about.membership?.myMembershipStatus;
  const {
    ydoc,
    provider,
    lifecycle,
    lastSaveError,
    connectionStatus,
    synced,
    isReadOnly,
    readOnlyCode,
    memberCount,
    connectedUsers,
    user,
  } = useCrdMemoProvider({ collaborationId: memoId });
  const { download: downloadMemoPdf, downloading: downloadingPdf } = useMemoPdfDownload(
    memo?.id,
    provider ? () => provider.requestDurability() : undefined
  );

  const markdownIntegration = useNativeMarkdownUpload(memo?.id);

  // Fullscreen + share parity with the legacy MUI MemoDialog (which exposed both
  // in its header). `CrdFullscreenButton` reads/toggles fullscreen via the DOM
  // Fullscreen API internally; the shell switches to `inset-0` when `fullscreen` is set.
  const { fullscreen } = useFullscreen();
  const isSmallScreen = useMediaQuery('(max-width: 599.95px)');
  const isFullscreen = fullscreen || isSmallScreen;

  const handleEditorReady = (editor: Editor) => {
    editorRef.current = editor;
  };

  const [renameMemo, { loading: savingDisplayName }] = useRenameMemoDocumentMutation();
  const [editingDisplayName, setEditingDisplayName] = useState(false);
  const [displayNameDraft, setDisplayNameDraft] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [closeBlocked, setCloseBlocked] = useState(false);
  const [closeFinalizing, setCloseFinalizing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [signingDialogOpen, setSigningDialogOpen] = useState(false);
  const [signedCopiesDialogOpen, setSignedCopiesDialogOpen] = useState(false);
  const refreshedAttemptId = useRef<string | undefined>(undefined);
  const notifiedEditorMountKey = useRef<string | undefined>(undefined);
  const closeInFlight = useRef(false);

  const [prepareMemoSigning] = usePrepareMemoSigningMutation();
  const [continueMemoSigning] = useContinueMemoSigningMutation();
  const signingFlow = useMemoSigningFlow({
    memoId,
    requestDurability: () => provider?.requestDurability() ?? Promise.reject(new Error('Memo is not connected')),
    prepare: async id => {
      // A failed signing step is shown as the signing dialog's error stage, which names the next step.
      const result = (await prepareMemoSigning({ variables: { memoID: id }, context: OWN_ERROR_HANDLING })).data
        ?.prepareMemoSigning;
      if (!result) throw new Error('Memo signing preparation returned no result');
      return result;
    },
    continueSigning: async attemptID => {
      const result = (await continueMemoSigning({ variables: { attemptID }, context: OWN_ERROR_HANDLING })).data
        ?.continueMemoSigning;
      if (!result) throw new Error('Memo signing continuation returned no result');
      return result.authorizeUrl;
    },
    navigate: url => globalThis.location.assign(url),
    returnContext:
      userModel && signingOrigin
        ? {
            userId: userModel.id,
            memoId,
            ...signingOrigin,
          }
        : undefined,
  });

  useEffect(() => {
    if (!refreshAfterSigningAttemptId || refreshedAttemptId.current === refreshAfterSigningAttemptId) return;
    refreshedAttemptId.current = refreshAfterSigningAttemptId;
    void refreshMemo();
  }, [refreshAfterSigningAttemptId, refreshMemo]);

  const handleEditorMounted = (focusTarget: HTMLElement) => {
    if (!open || !editorMountKey || !onEditorMounted) return;
    if (notifiedEditorMountKey.current === editorMountKey) return;
    notifiedEditorMountKey.current = editorMountKey;
    onEditorMounted(focusTarget);
  };
  const closeSigningDialog = () => setSigningDialogOpen(false);

  const privileges = memo?.myPrivileges ?? [];
  const hasUpdatePrivileges = privileges.includes(AuthorizationPrivilege.Update);
  const hasDeletePrivileges = privileges.includes(AuthorizationPrivilege.Delete);
  const hasContributePrivileges = privileges.includes(AuthorizationPrivilege.Contribute);
  const actor = authenticationMethodsData?.viewer.actor;
  const oidcProviders = actor && 'oidcProviders' in actor ? actor.oidcProviders : undefined;
  const authenticationMethodsReady = isAuthenticated && !authenticationMethodsLoading && !authenticationMethodsError;
  const hasSigningEntitlement = entitlements.includes(LicenseEntitlementType.SpaceFlagMemoSigning);
  const signingIdentityReady = !currentUserLoading && Boolean(userModel);
  const servedCanSign = memo?.canSign === true;
  const signingAvailableForActor =
    authenticationMethodsReady && servedCanSign && hasSigningEntitlement && signingIdentityReady;
  const hasLinkedCleverbase = oidcProviders?.includes('cleverbase') === true;
  const hasSigningAccess = canStartMemoSigning(servedCanSign, entitlements, oidcProviders, authenticationMethodsReady);
  const canSign = hasSigningAccess && signingIdentityReady;
  const signingIdentityLoading = hasSigningAccess && currentUserLoading;
  const showCleverbaseGuidance = signingAvailableForActor && !hasLinkedCleverbase && Boolean(provider);

  const canEditDisplayName = isContribution && hasUpdatePrivileges;
  const displayName = memo?.displayName ?? t('memo.errors.loading');

  const handleStartEdit = () => {
    setDisplayNameDraft(displayName);
    setEditingDisplayName(true);
  };

  const handleSaveDisplayName = async () => {
    if (!displayNameDraft.trim() || displayNameDraft === displayName) {
      setEditingDisplayName(false);
      return;
    }
    await renameMemo({ variables: { id: memoId, displayName: displayNameDraft.trim() } });
    setEditingDisplayName(false);
  };

  const handleCancelEdit = () => setEditingDisplayName(false);

  // After the close durability check, the framing and contribution cards show the edited text (memoPreview).
  const currentMarkdown = () => htmlToMarkdown(editorRef.current?.getHTML() ?? '');
  const finishClose = async () => {
    try {
      await updateMemoPreviewOnClose(editorRef.current, memoId, !!provider?.hasLocalEdits);
    } catch {
      notify(t('memo.previewRefreshFailed'), 'error');
    }
    onClose();
  };
  const handleClose = async () => {
    if (closeInFlight.current) return;
    const unsaved = !!provider?.hasUnsavedChanges;
    if (unsaved && !(lifecycle.kind === 'active' && lifecycle.access === 'write' && lifecycle.save !== 'offline')) {
      setCloseBlocked(true);
      return;
    }
    closeInFlight.current = true;
    try {
      if (unsaved && provider) {
        await withCloseFinalizing(setCloseFinalizing, () => provider.requestDurability());
      }
      await finishClose();
    } catch {
      setCloseBlocked(true);
    } finally {
      closeInFlight.current = false;
    }
  };
  const exportUnsavedMemo = async () => {
    try {
      const url = URL.createObjectURL(new Blob([await currentMarkdown()], { type: 'text/markdown' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${displayName || 'memo'}.md`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      notify(t('memo.unsavedClose.exportFailed'), 'error');
    }
  };

  // The footer Delete button opens the confirmation; the actual delete runs from the
  // confirmation's `onConfirm` so users can't remove a memo with a stray click.
  const handleRequestDelete = onDelete ? () => setDeleteDialogOpen(true) : undefined;

  const handleConfirmDelete = onDelete
    ? async () => {
        setIsDeleting(true);
        setDeleteDialogOpen(false);
        onClose();
        try {
          await onDelete();
        } finally {
          setIsDeleting(false);
        }
      }
    : undefined;

  const footerProps = mapMemoFooterProps({
    connectionStatus,
    saveStatus: lifecycle.kind === 'active' ? lifecycle.save : undefined,
    synced,
    isAuthenticated,
    isReadOnly,
    readOnlyCode,
    memberCount,
    connectedUsers,
    isContribution,
    hasDeletePrivileges,
    onDelete: handleRequestDelete,
    contentUpdatePolicy: updatePolicy,
    hasOwner: true,
    myMembershipStatus,
  });
  const footerStatusLabel = closeFinalizing
    ? t('memo.footer.finalizing')
    : footerProps.saveStatus
      ? t(`memo.footer.${footerProps.saveStatus}` as const)
      : footerProps.connectionStatus === 'connected'
        ? t('memo.footer.saved')
        : footerProps.connectionStatus === 'connecting'
          ? t('memo.footer.connecting')
          : t('memo.footer.disconnected');

  // The connection-loading overlay below blocks interaction until the provider
  // is `connected` AND the initial sync packet has arrived. By the time the
  // overlay disappears, the editor is built with the final disabled state
  // (permission-driven only), so it does not need to rebuild mid-session.
  // Once the document has synced, transient transport loss keeps the same local
  // Y.Doc mounted and editable; the provider converges it on its next ordinary dial.
  const isConnectionReady = synced;
  const editorDisabled = isReadOnly || !hasContributePrivileges;

  const title = (
    <MemoDisplayName
      displayName={displayName}
      value={displayNameDraft}
      readOnly={!canEditDisplayName}
      editing={editingDisplayName}
      saving={savingDisplayName}
      onChange={setDisplayNameDraft}
      onEdit={handleStartEdit}
      onSave={handleSaveDisplayName}
      onCancel={handleCancelEdit}
    />
  );

  const showLoadingState = loading || !memo || !ydoc || !provider;

  const headerActions = (
    <>
      {/* The native Document serves no signatures yet: the signed-copies count reads "not available yet", never a 0. */}
      {memo && (
        <span className="inline-flex items-center gap-1 text-caption text-muted-foreground">
          <FileSignature aria-hidden="true" className="size-4" />
          {t('memo.signing.signedCopiesNotAvailable')}
        </span>
      )}
      {(canSign || signingIdentityLoading) && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mr-2"
          disabled={!provider || !signingIdentityReady || signingFlow.stage === 'preparing'}
          onClick={() => {
            setSigningDialogOpen(true);
            void signingFlow.prepare();
          }}
        >
          <FileSignature aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">{t('memo.signing.title')}</span>
        </Button>
      )}
      {showCleverbaseGuidance && (
        <div className="flex max-w-56 flex-col items-end gap-1 text-right">
          <Button type="button" variant="outline" size="sm" disabled={true}>
            <FileSignature aria-hidden="true" />
            {t('memo.signing.title')}
          </Button>
          <span className="text-caption text-muted-foreground">{t('memo.signing.cleverbaseRequired')}</span>
          <a
            href="https://alkem.io/documentation/en-US/how-to/connected-accounts"
            target="_blank"
            rel="noreferrer"
            className="text-caption text-primary underline underline-offset-2 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t('memo.signing.connectCleverbase')}
          </a>
        </div>
      )}
      {isAuthenticated && memo?.id && (
        <Tooltip>
          <TooltipTrigger asChild={true}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={downloadingPdf}
              aria-busy={downloadingPdf}
              onClick={() => void downloadMemoPdf()}
            >
              {downloadingPdf ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <Download aria-hidden="true" />
              )}
              {/* Icon-only so the non-wrapping header row keeps Share/Close on screen;
                  the sr-only label keeps the accessible name and the tooltip names it visually. */}
              <span className="sr-only">{t('memo.downloadPdf.button')}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent className="z-[80]">{t('memo.downloadPdf.tooltip')}</TooltipContent>
        </Tooltip>
      )}
      {/* Share dropdown. For users who can update the memo, it also hosts the content-update-policy
          control (Owner / Admins / Contributors) — parity with the CRD whiteboard and the legacy MUI
          memo dialog, and what makes the footer's "ask the owner to change the share settings" message
          actionable. The component is generic via `elementType="memo"`. */}
      <ShareButton url={memo?.url} disabled={!memo?.url}>
        {hasUpdatePrivileges && (
          <CrdCollaborationSettings element={memo} elementType="memo" updatePolicy={updatePolicy} />
        )}
      </ShareButton>
      {!isSmallScreen && <CrdFullscreenButton label={tCommon('fullscreen')} />}
    </>
  );

  return (
    <>
      <MemoEditorShell
        onMounted={handleEditorMounted}
        open={open}
        fullscreen={isFullscreen}
        onClose={handleClose}
        title={title}
        headerActions={headerActions}
        footer={
          <MemoCollabFooter
            {...footerProps}
            saveStatus={closeFinalizing ? 'finalizing' : footerProps.saveStatus}
            statusLabel={footerStatusLabel}
            saveErrorLabel={lastSaveError ? t('memo.footer.saveFailed') : undefined}
            // The native Document serves no creator yet: the policy-locked footer names the owner "not available yet".
            owner={{ name: t('memo.footer.ownerNotAvailable') }}
          />
        }
      >
        {showLoadingState ? (
          <Loading text={t('memo.errors.loading')} />
        ) : (
          <div className="h-full p-3 relative">
            {/* The collaborative editor is only mounted once the unified collab
                provider is fully connected and the initial Yjs sync has
                completed. Mounting earlier produces an editor instance that
                attaches to an empty/partial ydoc, which Tiptap then has to
                rebuild on the next render — and the rebuild race is what
                made just-created memos appear stuck on the first 1–3 opens
                (toolbar visible, typing ignored). Holding the mount means
                the editor's first render is its final render, with
                `disabled` driven purely by permissions. Mirrors the MUI
                memo dialog's "Connecting to collaboration service…" overlay. */}
            {isConnectionReady ? (
              <CollaborativeMarkdownEditor
                ydoc={ydoc as unknown as YDocLike}
                provider={provider as unknown as CollabProviderLike}
                user={{ name: user.name, color: user.color }}
                disabled={editorDisabled}
                onReady={handleEditorReady}
                className="h-full"
                onImageUpload={markdownIntegration.uploadImage}
                iframeAllowedUrls={markdownIntegration.iframeAllowedUrls}
                onError={markdownIntegration.onError}
                hideEmbedOption={true}
              />
            ) : (
              <Loading text={t('memo.footer.readonlyReason.connecting')} />
            )}
          </div>
        )}
      </MemoEditorShell>
      {handleConfirmDelete && (
        <ConfirmationDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title={t('memo.deleteConfirm.title')}
          description={t('memo.deleteConfirm.body')}
          confirmLabel={t('memo.deleteConfirm.confirm')}
          onConfirm={handleConfirmDelete}
          variant="destructive"
          loading={isDeleting}
        />
      )}
      <ConfirmationDialog
        open={closeBlocked}
        onOpenChange={setCloseBlocked}
        variant="discard"
        title={t('memo.unsavedClose.title')}
        description={t('memo.unsavedClose.description')}
        saveLabel={t('memo.unsavedClose.wait')}
        discardLabel={t('memo.unsavedClose.discard')}
        cancelLabel={t('memo.unsavedClose.export')}
        onSave={() => setCloseBlocked(false)}
        onDiscard={onClose}
        onCancel={() => void exportUnsavedMemo()}
      />
      <MemoSigningDialog
        open={signingDialogOpen}
        onOpenChange={open => !open && closeSigningDialog()}
        mode="signing"
        stage={signingFlow.stage}
        previewUrl={signingFlow.attempt?.previewUrl}
        onContinue={() => void signingFlow.continueSigning()}
        onClose={closeSigningDialog}
      />
      <MemoSignedCopiesDialogConnector
        open={signedCopiesDialogOpen}
        memoId={memoId}
        onOpenChange={setSignedCopiesDialogOpen}
      />
    </>
  );
}
