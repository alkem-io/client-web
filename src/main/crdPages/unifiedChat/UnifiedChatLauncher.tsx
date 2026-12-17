import { type ComponentProps, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { trackChatOpen } from '@/core/analytics/events/unifiedChat';
import { lazyWithGlobalErrorHandler } from '@/core/lazyLoading/lazyWithGlobalErrorHandler';
import { useMatrixConnectionLost } from '@/core/matrix/useMatrixConnectionLost';
import { ChatPanel } from '@/crd/components/chat/ChatPanel';
import { FloatingChatLauncher } from '@/crd/components/chat/FloatingChatLauncher';
import { useScreenSize } from '@/crd/hooks/useMediaQuery';
import { useConfig } from '@/domain/platform/config/useConfig';
import { ROUTE_HOME } from '@/domain/platform/routes/constants';
import { absolutiseToMainDomain } from '@/main/routing/urlBuilders';
import { useIncomingCallLabel } from '@/main/userMessaging/calls/useIncomingCallLabel';
import { useMatrixCatchingUp } from '@/main/userMessaging/matrix/useMatrixCatchingUp';
import { useUserMessagingContext } from '@/main/userMessaging/UserMessagingContext';
import { useUnreadConversationsCount } from '@/main/userMessaging/useUnreadConversationsCount';
import type { UnifiedChatPanelConnector as PanelConnector } from './UnifiedChatPanelConnector';
import { CHAT_DEEP_LINK_PARAM, useChatDeepLinkOpen } from './useChatDeepLink';

const UnifiedChatPanelConnector = lazyWithGlobalErrorHandler<ComponentProps<typeof PanelConnector>>(() =>
  import('./UnifiedChatPanelConnector').then(module => ({ default: module.UnifiedChatPanelConnector }))
);

type UnifiedChatLauncherProps = {
  /** Suppressed on auth routes / fullscreen editors (decided by the mount site). */
  hidden?: boolean;
};

export const UnifiedChatLauncher = ({ hidden }: UnifiedChatLauncherProps) => {
  const { t } = useTranslation('crd-chat');
  const { locations } = useConfig();
  const { isEnabled, isOpen, setIsOpen, openRequestCount, selectedConversationId } = useUserMessagingContext();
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

  const conversation =
    new URLSearchParams(window.location.search).get(CHAT_DEEP_LINK_PARAM) ?? selectedConversationId ?? '';
  const chatPath = `${ROUTE_HOME}?${new URLSearchParams({ [CHAT_DEEP_LINK_PARAM]: conversation })}`;
  const chatHref = absolutiseToMainDomain(chatPath, locations?.domain);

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
          {chatHref !== chatPath ? (
            <ChatPanel
              open={isOpen}
              title={t('panel.title')}
              onClose={() => setIsOpen(false)}
              closeLabel={t('launcher.close')}
              backLabel={t('thread.back')}
              muteSoundLabel={t('panel.muteSound')}
              unmuteSoundLabel={t('panel.unmuteSound')}
              expandLabel={t('panel.expand')}
              collapseLabel={t('panel.collapse')}
            >
              <a className="self-center p-4 text-primary underline" href={chatHref}>
                {t('panel.openOnMainSite')}
              </a>
            </ChatPanel>
          ) : (
            <UnifiedChatPanelConnector key={openRequestCount} catchingUp={catchingUp} connectionLost={connectionLost} />
          )}
        </Suspense>
      )}
    </>
  );
};
