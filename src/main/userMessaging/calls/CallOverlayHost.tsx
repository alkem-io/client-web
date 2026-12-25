import type { MatrixClient, Room } from 'matrix-js-sdk';
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { isAppMode } from '@/core/appMode/isAppMode';
import { lazyWithGlobalErrorHandler } from '@/core/lazyLoading/lazyWithGlobalErrorHandler';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { CallChatPanel } from '@/crd/components/call/CallChatPanel';
import { CallChatToggle } from '@/crd/components/call/CallChatToggle';
import { CallOverlay } from '@/crd/components/call/CallOverlay';
import { SilentErrorBoundary } from '@/crd/components/common/SilentErrorBoundary';
import { callOf, isRing } from '../matrix/matrixEvents';
import { liveEvents, notificationCount, ROOM_RECEIPT, ROOM_UNREAD_NOTIFICATIONS } from '../matrix/matrixRooms';
import { getCallConfig } from './callConfig';
import { closeCall, setCallChatOpen, useCallOverlay } from './callOverlayStore';
import { useRoomCallSession } from './useRoomCallSession';
import { buildElementCallWidgetUrl, ELEMENT_CALL_LICENSE_PAGE, isDirectCallIntent } from './widgetUrl';

// The widget API and its driver load only when a call opens.
const CallWidgetFrame = lazyWithGlobalErrorHandler(() => import('./CallWidgetFrame'));
// The chat loads only when it is first shown. Not with the global handler: its dialog offers to reload the page,
// which would end the call, and opens behind the call window.
const CallChat = lazy(() => import('@/main/crdPages/unifiedChat/CallChat'));

/**
 * Whether the ring of the call the user answered is unread: the server counts it, like a message. That is the newest
 * ring from someone else, unless its caller left before the user joined: then it is a missed call. Judged by the
 * receipt the server holds, as that count is: the SDK's own guess takes joining the call for reading its ring.
 */
const hasUnreadAnsweredRing = (room: Room): boolean => {
  const events = liveEvents(room);
  const readUpTo = room.getEventReadUpTo(room.myUserId, true);
  const index = events.findLastIndex(event => isRing(event) && event.sender !== room.myUserId);
  if (index <= events.findIndex(event => event.eventId === readUpTo)) {
    return false;
  }
  const ring = events[index];
  // As of the ring itself: until the user's join arrives it still rings, however long the call takes to load.
  const { outcome } = callOf(ring, events.slice(index + 1), ring.timestamp);
  return outcome === 'answered' || outcome === 'ringing';
};

/** Whether the room has something the user has not read, as sync last told, besides the ring of the call answered. */
const useHasUnread = (room: Room | null): boolean =>
  useSyncExternalStore(
    listener => {
      // One sync tells the count before the receipt that reads the ring.
      room?.on(ROOM_UNREAD_NOTIFICATIONS, listener);
      room?.on(ROOM_RECEIPT, listener);
      return () => {
        room?.off(ROOM_UNREAD_NOTIFICATIONS, listener);
        room?.off(ROOM_RECEIPT, listener);
      };
    },
    () => room !== null && notificationCount(room) > (hasUnreadAnsweredRing(room) ? 1 : 0)
  );

/**
 * Hosts this tab's call above every page. Mounted at the root, so the call
 * survives navigation and closing the chat panel. The call ends with its own
 * hang-up, a confirmed close, or the platform's chat session going away
 * (sign-out or a replaced session) — the call was made with that session.
 */
export const CallOverlayHost = () => {
  const { t, i18n } = useTranslation('crd-chat');
  const session = useCallOverlay();
  const client = useMatrixClient();
  const { isJoinedHere, startedTs } = useRoomCallSession(session?.matrixRoomId ?? null);
  const hasUnread = useHasUnread((session && client?.getRoom(session.matrixRoomId)) ?? null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const chatToggleRef = useRef<HTMLButtonElement>(null);
  const hangupRef = useRef<(() => Promise<void>) | null>(null);
  const ownerRef = useRef<{ widgetId: string; client: MatrixClient } | null>(null);

  useEffect(() => {
    if (!session) {
      ownerRef.current = null;
      setConfirmOpen(false);
      return;
    }
    if (!client) {
      closeCall(session.widgetId);
      return;
    }
    if (ownerRef.current?.widgetId !== session.widgetId) {
      ownerRef.current = { widgetId: session.widgetId, client };
    } else if (ownerRef.current.client !== client) {
      closeCall(session.widgetId);
    }
  }, [session, client]);

  if (!session || !client) {
    return null;
  }

  const requestClose = () => {
    if (isJoinedHere) {
      setConfirmOpen(true);
    } else {
      closeCall(session.widgetId);
    }
  };

  const leaveAndClose = async () => {
    setConfirmOpen(false);
    await hangupRef.current?.();
    closeCall(session.widgetId);
  };

  const hideChat = () => {
    // Before the chat is hidden, and focus lost with it.
    chatToggleRef.current?.focus();
    setCallChatOpen(false);
  };

  const src = buildElementCallWidgetUrl({
    widgetId: session.widgetId,
    parentOrigin: window.location.origin,
    matrixRoomId: session.matrixRoomId,
    userId: client.getUserId() ?? '',
    deviceId: client.getDeviceId() ?? '',
    baseUrl: client.baseUrl,
    intent: session.intent,
    lang: i18n.language,
  });

  return (
    <CallOverlay
      open={true}
      label={t('call.overlayLabel')}
      closeLabel={t('call.close')}
      onRequestClose={requestClose}
      onEscape={session.chatOpen ? hideChat : undefined}
      headerActions={
        <CallChatToggle
          ref={chatToggleRef}
          open={session.chatOpen}
          label={session.chatOpen ? t('launcher.close') : t('launcher.open')}
          hasUnread={hasUnread}
          newMessagesLabel={t('call.chat.newMessages')}
          onToggle={session.chatOpen ? hideChat : () => setCallChatOpen(true)}
        />
      }
      sidePanel={
        session.chatOpened && (
          <CallChatPanel
            key={session.widgetId}
            open={session.chatOpen}
            label={t('panel.title')}
            backToCallLabel={t('call.chat.backToCall')}
            onBackToCall={hideChat}
            startedAt={startedTs}
          >
            <SilentErrorBoundary
              fallback={
                <p role="alert" className="p-4 text-body text-muted-foreground">
                  {t('call.chat.loadFailed')}
                </p>
              }
            >
              <Suspense fallback={null}>
                <CallChat conversationId={session.conversationId} inView={session.chatOpen} />
              </Suspense>
            </SilentErrorBoundary>
          </CallChatPanel>
        )
      }
      sidePanelHidden={!session.chatOpen}
      // The app's WebView has no second window: a new-tab link to the platform's own origin
      // would replace the page and end the call, so the app shows no license link.
      licenseHref={isAppMode() ? undefined : ELEMENT_CALL_LICENSE_PAGE}
      licenseLabel={t('call.license')}
      licenseNewTabLabel={t('call.opensInNewTab')}
      confirm={{
        open: confirmOpen,
        title: t('call.leaveConfirm.title'),
        // A direct call ends for the other person once one of the two leaves.
        description: t(
          isDirectCallIntent(session.intent) ? 'call.leaveConfirm.descriptionDirect' : 'call.leaveConfirm.description'
        ),
        confirmLabel: t('call.leaveConfirm.confirm'),
        cancelLabel: t('call.leaveConfirm.cancel'),
        onConfirm: () => {
          void leaveAndClose();
        },
        onCancel: () => setConfirmOpen(false),
      }}
    >
      <Suspense fallback={null}>
        <CallWidgetFrame
          key={session.widgetId}
          widgetId={session.widgetId}
          src={src}
          title={t('call.overlayLabel')}
          client={client}
          matrixRoomId={session.matrixRoomId}
          livekitServiceUrl={getCallConfig().livekitServiceUrl}
          hangupRef={hangupRef}
        />
      </Suspense>
    </CallOverlay>
  );
};
