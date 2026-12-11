import { ScanEye } from 'lucide-react';
import { type ReactNode, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { useFullscreen } from '@/core/ui/fullscreen/useFullscreen';
import { CrdFullscreenButton } from '@/crd/components/common/CrdFullscreenButton';
import { Loading } from '@/crd/components/common/Loading';
import { ShareButton } from '@/crd/components/common/ShareButton';
import { useMediaQuery } from '@/crd/hooks/useMediaQuery';
import { Button } from '@/crd/primitives/button';
import { Separator } from '@/crd/primitives/separator';
import type { CollaborationState } from '@/domain/collaboration/realTimeCollaboration/unifiedCollabProvider';
import { useWhiteboardViewState } from '@/domain/collaboration/whiteboard/WhiteboardsManagement/useWhiteboardViewState';
import { CalloutShareOnAlkemioForm } from '@/main/crdPages/space/callout/CalloutShareOnAlkemioForm';
import { CrdCollaborationSettings } from '@/main/crdPages/whiteboard/CrdCollaborationSettings';
import { CrdWhiteboardGuestAccessControls } from '@/main/crdPages/whiteboard/CrdWhiteboardGuestAccessControls';
import { WhiteboardAssistantButton } from '@/main/crdPages/whiteboard/WhiteboardAssistantButton';
import type { MemoSigningOrigin } from '@/main/ui/layout/memoSigningReturnStorage';
import type { WhiteboardDetails } from './CrdWhiteboardDialog';
import CrdWhiteboardDialog from './CrdWhiteboardDialog';
import { CrdWhiteboardSaveStatus } from './CrdWhiteboardSaveStatus';

export interface CrdWhiteboardViewProps {
  whiteboardId?: string;
  whiteboard: WhiteboardDetails | undefined;
  authorization: { myPrivileges?: AuthorizationPrivilege[] } | undefined;
  whiteboardShareUrl: string;
  guestShareUrl?: string;
  displayName?: ReactNode;
  readOnlyDisplayName?: boolean;
  loadingWhiteboards: boolean;
  preventWhiteboardDeletion?: boolean;
  requireDurableClose?: boolean;
  backToWhiteboards: () => void;
  onWhiteboardDeleted?: () => void;
  /** A post's whiteboard: its Sign action returns to this view (spec 027 FR-045). */
  signingOrigin?: Pick<MemoSigningOrigin, 'kind' | 'calloutId' | 'contributionId'>;
  refreshAfterSigningAttemptId?: string;
  onEditorMounted?: (focusTarget: HTMLElement) => void;
}

const CrdWhiteboardView = ({
  whiteboardId,
  whiteboard,
  authorization,
  backToWhiteboards,
  loadingWhiteboards,
  whiteboardShareUrl,
  guestShareUrl,
  displayName,
  readOnlyDisplayName,
  preventWhiteboardDeletion,
  requireDurableClose,
  onWhiteboardDeleted,
  signingOrigin,
  refreshAfterSigningAttemptId,
  onEditorMounted,
}: CrdWhiteboardViewProps) => {
  // aria-label-only use; disable suspense so this hook never suspends above the
  // component's internal <Suspense>, which would tear down the live canvas
  // (see docs/crd/suspense-teardown-audit.md).
  const { t: tWb } = useTranslation('crd-whiteboard', { useSuspense: false });
  const { t: tCommon } = useTranslation('crd-common', { useSuspense: false });
  const [consecutiveSaveErrors, setConsecutiveSaveErrors] = useState(0);
  const [previewSettingsDialogOpen, setPreviewSettingsDialogOpen] = useState(false);

  const {
    lastSuccessfulSavedDate,
    setLastSuccessfulSavedDate,
    updatePolicy,
    documentOwner,
    previewSettings,
    hasUpdatePrivileges,
    hasUpdateContentPrivileges,
    hasDeletePrivileges,
    hasPublicSharePrivilege,
    guestAccess,
    actionsState,
    actions,
  } = useWhiteboardViewState({ whiteboard, authorization, guestShareUrl, preventWhiteboardDeletion });

  const { fullscreen, setFullscreen } = useFullscreen();
  const isSmallScreen = useMediaQuery('(max-width: 599.95px)');
  const isFullscreen = fullscreen || isSmallScreen;

  const handleCancel = () => {
    backToWhiteboards();
    if (fullscreen) {
      setFullscreen(false);
    }
  };

  return (
    <Suspense fallback={<Loading />}>
      <CrdWhiteboardDialog
        entities={{
          whiteboard: whiteboard && {
            ...whiteboard,
            contentUpdatePolicy: updatePolicy,
            previewSettings: previewSettings ?? whiteboard.previewSettings,
          },
        }}
        lastSuccessfulSavedDate={lastSuccessfulSavedDate}
        actions={{
          onCancel: handleCancel,
          setConsecutiveSaveErrors,
          onDelete: async () => {
            if (!whiteboard) return;
            await actions.onDelete(whiteboard);
            onWhiteboardDeleted?.();
          },
          setLastSuccessfulSavedDate,
          onChangeDisplayName: actions.onChangeDisplayName,
          onClosePreviewSettingsDialog: () => setPreviewSettingsDialogOpen(false),
        }}
        options={{
          canEdit: hasUpdateContentPrivileges,
          canDelete: hasDeletePrivileges,
          show: Boolean(whiteboardId),
          dialogTitle: displayName,
          readOnlyDisplayName: readOnlyDisplayName || !hasUpdatePrivileges,
          fullscreen: isFullscreen,
          previewSettingsDialogOpen,
          requireDurableClose,
          signing: signingOrigin && { origin: signingOrigin, refreshAfterSigningAttemptId, onEditorMounted },
          headerActions: (collabState: CollaborationState) => (
            <>
              <ShareButton
                url={whiteboardShareUrl}
                disabled={!whiteboardShareUrl}
                // A just-issued guest link goes to a direct chat the ordinary Share on Alkemio way (WP-OFF1, L063).
                shareOnAlkemioSlot={
                  guestAccess.guestLink && (
                    <CalloutShareOnAlkemioForm
                      key={guestAccess.guestLink}
                      url={guestAccess.guestLink}
                      entityLabel={tCommon('common.whiteboard')}
                    />
                  )
                }
              >
                <CrdWhiteboardGuestAccessControls whiteboard={whiteboard} guestAccess={guestAccess} />
                {hasUpdatePrivileges && (
                  <>
                    {hasPublicSharePrivilege && <Separator />}
                    <CrdCollaborationSettings
                      element={whiteboard}
                      elementType="whiteboard"
                      documentOwner={documentOwner}
                      updatePolicy={updatePolicy}
                      guestAccessEnabled={guestAccess.enabled}
                    />
                  </>
                )}
              </ShareButton>

              {!isSmallScreen && <CrdFullscreenButton label={tCommon('fullscreen')} />}

              <CrdWhiteboardSaveStatus isSaved={consecutiveSaveErrors < 6} date={lastSuccessfulSavedDate} />

              {hasUpdatePrivileges && collabState.kind === 'active' && collabState.access === 'write' && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setPreviewSettingsDialogOpen(true)}
                  aria-label={tWb('preview.editButton')}
                >
                  <ScanEye />
                </Button>
              )}

              {whiteboard && <WhiteboardAssistantButton whiteboard={whiteboard} />}
            </>
          ),
        }}
        state={{
          loadingWhiteboardValue: loadingWhiteboards,
          ...actionsState,
        }}
      />
    </Suspense>
  );
};

export default CrdWhiteboardView;
