import { type ComponentProps, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { trackChatOpen } from '@/core/analytics/events/unifiedChat';
import { lazyWithGlobalErrorHandler } from '@/core/lazyLoading/lazyWithGlobalErrorHandler';
import { useMatrixConnectionLost } from '@/core/matrix/useMatrixConnectionLost';
import { FloatingChatLauncher } from '@/crd/components/chat/FloatingChatLauncher';
import { useScreenSize } from '@/crd/hooks/useMediaQuery';
import { useIncomingCallLabel } from '@/main/userMessaging/calls/useIncomingCallLabel';
import { useMatrixCatchingUp } from '@/main/userMessaging/matrix/useMatrixCatchingUp';
import { useUserMessagingContext } from '@/main/userMessaging/UserMessagingContext';
import { useUnreadConversationsCount } from '@/main/userMessaging/useUnreadConversationsCount';
import type { UnifiedChatPanelConnector as PanelConnector } from './UnifiedChatPanelConnector';
import { useChatDeepLinkOpen } from './useChatDeepLink';

const UnifiedChatPanelConnector = lazyWithGlobalErrorHandler<ComponentProps<typeof PanelConnector>>(() =>
  import('./UnifiedChatPanelConnector').then(module => ({ default: module.UnifiedChatPanelConnector }))
);

type UnifiedChatLauncherProps = {
  /** Suppressed on auth routes / fullscreen editors (decided by the mount site). */
  hidden?: boolean;
};

export const UnifiedChatLauncher = ({ hidden }: UnifiedChatLauncherProps) => {
  const { t } = useTranslation('crd-chat');
  const { isEnabled, isOpen, setIsOpen, openRequestCount } = useUserMessagingContext();
  const { isSmallScreen } = useScreenSize();
  const unreadCount = useUnreadConversationsCount();
  // A call not dealt with yet turns the launcher into a ringing phone, named as the tab title names it.
  const incomingCallLabel = useIncomingCallLabel();
  // `?chat={conversationID}` deep link (contract C-6 / US1) — opens the panel
  // on a cold load; this is the always-mounted spot that can do so (the panel
  // connector below only renders once `isOpen`).
  useChatDeepLinkOpen();
  // Tracked here, not in the panel: opening a chat from a notification brings the
  // app to the foreground before the panel mounts, and the panel would miss that.
  const catchingUp = useMatrixCatchingUp();
  // Also here so the lost-connection delay runs while the panel is closed.
  const connectionLost = useMatrixConnectionLost();

  if (!isEnabled || hidden) {
    return null;
  }

  return (
    <>
      <FloatingChatLauncher
        unreadCount={unreadCount}
        isOpen={isOpen}
        hidden={isSmallScreen && isOpen}
        onClick={() => {
          if (!isOpen) trackChatOpen('floatingButton');
          setIsOpen(!isOpen);
        }}
        openLabel={t('launcher.open')}
        closeLabel={t('launcher.close')}
        unreadLabel={t('launcher.unreadLabel')}
        incomingCallLabel={incomingCallLabel}
      />
      {/* A new mount per open request brings the panel back above a dialog opened over it since (e.g. Message from that dialog). */}
      {isOpen && (
        <Suspense fallback={null}>
          <UnifiedChatPanelConnector key={openRequestCount} catchingUp={catchingUp} connectionLost={connectionLost} />
        </Suspense>
      )}
    </>
  );
};
