import '@/core/i18n/config';
import { Suspense, useState } from 'react';
import { CookiesProvider } from 'react-cookie';
import { BrowserRouter, createRoutesFromElements, matchRoutes, useLocation } from 'react-router-dom';
import { Error40XBoundary } from '@/core/40XErrorHandler/ErrorBoundary';
import { ApmProvider, ApmUserSetter } from '@/core/analytics/apm/context';
import SentryErrorBoundaryProvider from '@/core/analytics/SentryErrorBoundaryProvider';
import { SentryTransactionScopeContextProvider } from '@/core/analytics/SentryTransactionScopeContext';
import { useRefreshOnMembershipChange } from '@/core/apollo/useRefreshOnMembershipChange';
import { isSecondFactorRequired, isSessionStoreUnavailable } from '@/core/apollo/v2/isSessionStoreUnavailable';
import { V2ApolloProvider } from '@/core/apollo/v2/V2ApolloProvider';
import { useAppDownloadInterception } from '@/core/appMode/useAppDownloadInterception';
import { AuthenticationProvider } from '@/core/auth/authentication/context/AuthenticationProvider';
import { IdentityRoute } from '@/core/auth/authentication/routing/IdentityRoute';
import {
  NativeFoundationContext,
  NativeFoundationProvider,
  useNativeFoundation,
} from '@/core/foundation/NativeFoundationProvider';
import { GlobalErrorProvider } from '@/core/lazyLoading/GlobalErrorContext';
import { lazyWithGlobalErrorHandler } from '@/core/lazyLoading/lazyWithGlobalErrorHandler';
import sentryBootstrap from '@/core/logging/sentry/bootstrap';
import { MatrixSession } from '@/core/matrix/MatrixSessionProvider';
import { NavigationHistoryTracker } from '@/core/routing/NavigationHistory';
import { preparedMatches, RouteWorkProviders } from '@/core/routing/RouteWorkProviders';
import ScrollToTop from '@/core/routing/ScrollToTop';
import { GlobalStateProvider } from '@/core/state/GlobalStateProvider';
import { FullscreenEditorProvider, useIsFullscreenEditorOpen } from '@/core/ui/fullscreen/FullscreenEditorContext';
import { useFullscreen } from '@/core/ui/fullscreen/useFullscreen';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { PendingMembershipsDialogProvider } from '@/domain/community/pendingMembership/PendingMembershipsDialogContext';
import { NativeCurrentUserProvider } from '@/domain/community/userCurrent/native/NativeCurrentUserProvider';
import { NativeConfigProvider } from '@/domain/platform/config/native/NativeConfigProvider';
import { useConfig } from '@/domain/platform/config/useConfig';
import { spaceRoute } from '@/domain/space/routing/spaceRouteDefinitions';
import { privateGraphQLEndpoint } from '@/main/constants/endpoints';
import { CookieSettingsProvider } from '@/main/cookies/CookieSettingsProvider';
import { CrdAwareErrorComponent } from '@/main/crdPages/error/CrdAwareErrorComponent';
import { UnifiedChatLauncher } from '@/main/crdPages/unifiedChat/UnifiedChatLauncher';
import { UnifiedChatProvider } from '@/main/crdPages/unifiedChat/UnifiedChatProvider';
import { InAppNotificationCountSubscriber } from '@/main/inAppNotifications/inAppNotificationCountSubscriber';
import { NativeInboxProvider } from '@/main/inAppNotifications/native/NativeInboxProvider';
import { OnlineStatusNotification } from '@/main/onlineStatus/OnlineStatusNotification';
import { TopLevelRoutes, topLevelRoutes } from '@/main/routing/TopLevelRoutes';
import { UnreadTabBadge } from '@/main/tabBadge/UnreadTabBadge';
import { AppPullToRefresh } from '@/main/ui/layout/AppPullToRefresh';
import { CallOverlayHost } from '@/main/userMessaging/calls/CallOverlayHost';
import { VersionHandling } from '@/main/versionHandling';
import { AssistantProvider, useAssistantContext } from './main/assistant/AssistantContext';
import { CrdAssistantButtonGate } from './main/assistant/CrdAssistantButtonGate';
import { PushNotificationProvider } from './main/pushNotifications/PushNotificationProvider';
import { useNativePushTapRouting } from './main/pushNotifications/useNativePushTapRouting';

const CrdGlobalErrorDialog = lazyWithGlobalErrorHandler(() => import('./main/crdPages/error/CrdGlobalErrorDialog'));
const AssistantDialog = lazyWithGlobalErrorHandler(() => import('./main/assistant/AssistantDialog'));
const ConversationEventsSubscriber = lazyWithGlobalErrorHandler<object>(() =>
  import('@/main/userMessaging/ConversationEventsSubscriber').then(module => ({
    default: module.ConversationEventsSubscriber,
  }))
);

function ChatSubscriberGate() {
  const { data } = useNativeFoundation();
  const authenticated = data?.viewer.session.authenticated ?? false;
  const [hasAuthenticated, setHasAuthenticated] = useState(authenticated);
  if (authenticated && !hasAuthenticated) setHasAuthenticated(true);
  if (!hasAuthenticated) return null;
  return (
    <Suspense fallback={null}>
      <ConversationEventsSubscriber />
    </Suspense>
  );
}

function AssistantDialogGate() {
  const { isOpen, panelContext } = useAssistantContext();
  const open = isOpen && panelContext === null;
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  if (!opened) return null;
  return (
    <Suspense fallback={null}>
      <AssistantDialog />
    </Suspense>
  );
}

/** Renders the CRD global (chunk-load) error dialog. */
function GlobalErrorDialogGate() {
  return (
    <Suspense fallback={null}>
      <CrdGlobalErrorDialog />
    </Suspense>
  );
}

/**
 * Mounted inside `BrowserRouter` and above `PushNotificationProvider` (which
 * short-circuits while unauthenticated) because the tap listener must be live on
 * every app start, signed in or not — see the hook for why.
 */
function NativePushTapRouter() {
  useNativePushTapRouting();
  return null;
}

/** The unified chat's floating launcher beside every page but the identity pages, hidden while a fullscreen editor is open. */
/** Mounted inside the current-user provider: the hook needs the Apollo client and the signed-in state (#10611). */
function RefreshOnMembershipChange() {
  useRefreshOnMembershipChange();
  return null;
}

function UnifiedChatGate() {
  const location = useLocation();
  // As upstream (16f797efe root.tsx:104-107): browser fullscreen hides the launchers too, not only the fullscreen editor.
  const { fullscreen: browserFullscreen } = useFullscreen();
  const editorFullscreen = useIsFullscreenEditorOpen();
  const fullscreen = browserFullscreen || editorFullscreen;
  const identityPage = matchRoutes(createRoutesFromElements(IdentityRoute()), location);
  return (
    <>
      {/* Before the chat, so the dimmed page behind the expanded chat (same z-50)
          also covers this launcher. */}
      {identityPage || fullscreen ? null : <CrdAssistantButtonGate />}
      {identityPage ? null : <UnifiedChatLauncher hidden={fullscreen} />}
      {/* Not subject to the identity-page or fullscreen hiding: a running call outlives every route and editor. */}
      <CallOverlayHost />
    </>
  );
}

function AppDownloadInterceptor() {
  useAppDownloadInterception();
  return null;
}

/** Starts Sentry with the served settings (SentryErrorBoundaryProvider, mounted above the configuration, sees none). */
function SentryBootstrap() {
  const { sentry } = useConfig();
  sentryBootstrap(sentry?.enabled, sentry?.endpoint, sentry?.environment);
  return null;
}

export default function Root() {
  const [coldSpacePath] = useState(() => {
    const path = window.location.pathname;
    return preparedMatches(topLevelRoutes, path).includes(spaceRoute) ? path : undefined;
  });
  return (
    <CookiesProvider>
      <V2ApolloProvider uri={privateGraphQLEndpoint}>
        {/* As legacy root.tsx: every route's useTransactionScope (e.g. /required) finds its provider. */}
        <SentryTransactionScopeContextProvider>
          <SentryErrorBoundaryProvider>
            <GlobalStateProvider>
              <GlobalErrorProvider>
                <BrowserRouter>
                  <NativePushTapRouter />
                  <AppDownloadInterceptor />
                  <NativeFoundationProvider coldSpacePath={coldSpacePath}>
                    <RouteWorkProviders routes={topLevelRoutes}>
                      <FullscreenEditorProvider>
                        <NavigationHistoryTracker />
                        <ScrollToTop />
                        <VersionHandling />
                        <OnlineStatusNotification />
                        <AppPullToRefresh />
                        <NativeConfigProvider
                          matrixSession={sessionBaseUrl => <MatrixSession sessionBaseUrl={sessionBaseUrl} />}
                        >
                          {/* Upstream mounts Sentry, the authentication context and APM under its configuration provider;
                                  here that is the native configuration, which carries the telemetry settings and the Kratos
                                  public URL (useKratosClient), so they read it as upstream's do. */}
                          <SentryBootstrap />
                          <AuthenticationProvider>
                            <ApmProvider>
                              <NativeFoundationContext.Consumer>
                                {foundation =>
                                  foundation?.notServed ? (
                                    <ContentUnavailable />
                                  ) : foundation?.error &&
                                    !isSessionStoreUnavailable(foundation.error) &&
                                    !isSecondFactorRequired(foundation.error.networkError) ? (
                                    <p role="alert">{foundation.error.message}</p>
                                  ) : null
                                }
                              </NativeFoundationContext.Consumer>
                              <NativeCurrentUserProvider>
                                <PendingMembershipsDialogProvider>
                                  <PushNotificationProvider>
                                    <AssistantProvider>
                                      <RefreshOnMembershipChange />
                                      <ApmUserSetter />
                                      <AssistantDialogGate />
                                      {/* Inside the config, which carries the privacy link of the Cookie settings sheet. */}
                                      <CookieSettingsProvider>
                                        <NativeInboxProvider>
                                          {/* Always mounted, as upstream mounts it: the bell's unread count and its sound. */}
                                          <InAppNotificationCountSubscriber />
                                          <UnifiedChatProvider>
                                            {/* Keep chat sound, calls and online settings subscribed after sign-in,
                                                including during foundation refreshes and with the chat panel closed. */}
                                            <ChatSubscriberGate />
                                            {/* Inside the chat and inbox providers, whose unread counts it shows. */}
                                            <UnreadTabBadge />
                                            {/* Inside the Cookie settings provider, so the footer's Cookie settings entry
                                                    also opens the one sheet on the 403, 404 and error pages. */}
                                            <Error40XBoundary
                                              errorComponent={errorState => <CrdAwareErrorComponent {...errorState} />}
                                            >
                                              <TopLevelRoutes />
                                              <GlobalErrorDialogGate />
                                            </Error40XBoundary>
                                            <UnifiedChatGate />
                                          </UnifiedChatProvider>
                                        </NativeInboxProvider>
                                      </CookieSettingsProvider>
                                    </AssistantProvider>
                                  </PushNotificationProvider>
                                </PendingMembershipsDialogProvider>
                              </NativeCurrentUserProvider>
                            </ApmProvider>
                          </AuthenticationProvider>
                        </NativeConfigProvider>
                      </FullscreenEditorProvider>
                    </RouteWorkProviders>
                  </NativeFoundationProvider>
                </BrowserRouter>
              </GlobalErrorProvider>
            </GlobalStateProvider>
          </SentryErrorBoundaryProvider>
        </SentryTransactionScopeContextProvider>
      </V2ApolloProvider>
    </CookiesProvider>
  );
}
