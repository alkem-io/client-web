import { format } from 'date-fns';
import { type ReactNode, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router-dom';
import { trackChatOpen } from '@/core/analytics/events/unifiedChat';
import { isSessionStoreUnavailable } from '@/core/apollo/v2/isSessionStoreUnavailable';
import { type Appearance, getAppearance, setAppearance } from '@/core/appearance/appearance';
import { isAppMode } from '@/core/appMode/isAppMode';
import { isStandaloneDisplay } from '@/core/appMode/isStandaloneDisplay';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { lazyWithGlobalErrorHandler } from '@/core/lazyLoading/lazyWithGlobalErrorHandler';
import { useIsFullscreenEditorOpen } from '@/core/ui/fullscreen/FullscreenEditorContext';
import { BreadcrumbsTrail } from '@/crd/components/common/BreadcrumbsTrail';
import { DownNoticeBanner } from '@/crd/components/common/DownNoticeBanner';
import { MobileBreadcrumbs } from '@/crd/components/common/MobileBreadcrumbs';
import { SecondFactorReminderBanner } from '@/crd/components/common/SecondFactorReminderBanner';
import { CrdLayout } from '@/crd/layouts/CrdLayout';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import { getInitials } from '@/crd/lib/getInitials';
import { MarkdownConfigProvider } from '@/crd/lib/markdownConfig';
import { Button } from '@/crd/primitives/button';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import {
  PendingMembershipsDialogType,
  usePendingMembershipsDialog,
} from '@/domain/community/pendingMembership/PendingMembershipsDialogContext';
import { usePendingInvitationsCount } from '@/domain/community/pendingMembership/usePendingInvitationsCount';
import { LanguageOfferBannerConnector } from '@/domain/language/LanguageOfferBannerConnector';
import { useConfig } from '@/domain/platform/config/useConfig';
import { useCookieSettings } from '@/main/cookies/CookieSettingsProvider';
import { useNativeInbox } from '@/main/inAppNotifications/native/NativeInboxProvider';
import { SearchProvider, useSearch } from '@/main/search/SearchContext';
import { BreadcrumbsProvider, useBreadcrumbs } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import { BannerOverlayProvider, useBannerOverlay } from '@/main/ui/layout/BannerOverlayContext';
import { LayoutWidthProvider, useSpaceFullWidthActive } from '@/main/ui/layout/LayoutWidthContext';
import { MemoSigningReturnProvider } from '@/main/ui/layout/MemoSigningReturnContext';
import { MemoSigningReturnDialogConnector } from '@/main/ui/layout/MemoSigningReturnDialogConnector';
import { platformLogoSrc, toPlatformLogoId } from '@/main/ui/layout/platformLogo';
import { useCrdNavigation } from '@/main/ui/layout/useCrdNavigation';
import { useCrdUser } from '@/main/ui/layout/useCrdUser';
import { useDownNoticeBanner } from '@/main/ui/layout/useDownNoticeBanner';
import { useSecondFactorReminder } from '@/main/ui/layout/useSecondFactorReminder';
import { useIncomingCallLabel } from '@/main/userMessaging/calls/useIncomingCallLabel';
import { useUserMessagingContext } from '@/main/userMessaging/UserMessagingContext';
import { useUnreadConversationsCount } from '@/main/userMessaging/useUnreadConversationsCount';

const CrdPendingMembershipsDialog = lazyWithGlobalErrorHandler(
  () => import('@/main/crdPages/dashboard/CrdPendingMembershipsDialog')
);
const HelpDialog = lazyWithGlobalErrorHandler(() => import('@/main/crdPages/help/CrdHelpDialog'));
const CrdSearchOverlay = lazyWithGlobalErrorHandler(() => import('@/main/crdPages/search/CrdSearchOverlay'));

// "27 Nov 2026, 13:00 CET", in the viewer's zone (en-GB names the European zones; others read
// "GMT-5"). Non-breaking spaces keep it on one line in the notice.
const formatNoticeDate = (date: Date, language: string) => {
  const zone = new Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' })
    .formatToParts(date)
    .find(part => part.type === 'timeZoneName')?.value;
  const text = format(date, 'd MMM yyyy, HH:mm', { locale: resolveDateFnsLocale(language) });
  return `${text} ${zone ?? ''}`.trim().replace(/ /g, '\u00a0');
};

function CrdLayoutConnector({ children }: { children?: ReactNode }) {
  const { user, userModel, isAuthenticated, isAdmin } = useCrdUser();
  const { integration: { iframeAllowedUrls = [] } = {} } = useConfig();
  const {
    navigationHrefs,
    footerLinks,
    languages,
    currentLanguage,
    currentPath,
    handleLanguageChange,
    platformNavigationItems,
  } = useCrdNavigation();

  const { t } = useTranslation();
  const foundation = useNativeFoundation();
  const fullscreen = useIsFullscreenEditorOpen();
  const viewer = !foundation.loading && !foundation.error ? foundation.data?.viewer : undefined;
  // The header face is the effective actor's from the foundation (a user, guest or organization), with upstream's role
  // labels; the native user model maps users only.
  const actor = viewer?.actor;
  const actorName = actor?.about?.displayName ?? '';
  const headerUser = actor?.about
    ? { ...user, name: actorName, initials: getInitials(actorName), avatarUrl: aboutImage(actor.about, 'avatar')?.uri }
    : undefined;
  // The notifications bell reads the native inbox (the native replacement of the in-app notifications store).
  const inbox = useNativeInbox();
  const { isEnabled: messagingEnabled, isOpen: messagingOpen, setIsOpen: setMessagingOpen } = useUserMessagingContext();
  const unreadMessagesCount = useUnreadConversationsCount();
  const incomingCallLabel = useIncomingCallLabel();
  const { setOpenDialog } = usePendingMembershipsDialog();
  const { count: pendingInvitationsCount } = usePendingInvitationsCount();
  const { openSearch } = useSearch();
  const { openCookieSettings } = useCookieSettings();
  const [isHelpDialogOpen, setIsHelpDialogOpen] = useState(false);
  const [appearance, setAppearanceState] = useState(getAppearance);
  const { visible: downNoticeVisible, notice: downNotice, dismiss: dismissDownNotice } = useDownNoticeBanner();
  const breadcrumbItems = useBreadcrumbs();
  const overlayBanner = useBannerOverlay();
  const secondFactorReminder = useSecondFactorReminder();
  // Full-width is owned per-space by the space page; the global header reads
  // the live value here only so its top bar stays aligned with the body.
  const headerFullWidth = useSpaceFullWidthActive();

  // Signing out leaves the client: the platform session ends at the identity gateway's logout route.
  const handleLogout = () => {
    window.location.assign(navigationHrefs.logout);
  };

  // FC-I4: a session-store outage is a retryable notice, never a silent sign-out.
  const sessionStoreAlert =
    !foundation.loading && !viewer && isSessionStoreUnavailable(foundation.error) ? (
      <div role="alert" className="flex items-center justify-center gap-2 p-3">
        <p>{t('apollo.errors.network.session_store_unavailable')}</p>
        <Button variant="outline" onClick={() => void foundation.refetch().catch(() => undefined)}>
          {t('apollo.errors.network.retry')}
        </Button>
      </div>
    ) : null;

  const handleAppearanceChange = (next: Appearance) => {
    setAppearance(next);
    setAppearanceState(next);
  };

  const handlePendingMembershipsClick = () => {
    setOpenDialog({ type: PendingMembershipsDialogType.PendingMembershipsList });
  };

  // Cmd+K / Ctrl+K keyboard shortcut to open search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        openSearch();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [openSearch]);

  return (
    <MarkdownConfigProvider iframeAllowedUrls={iframeAllowedUrls}>
      {/* Language offer banner — shown AFTER cookie consent resolves, never pre-empting it (R-9). */}
      <LanguageOfferBannerConnector />
      <CrdLayout
        user={headerUser}
        authenticated={foundation.loading ? 'loading' : !viewer ? 'unavailable' : viewer.session.authenticated}
        // The own profile links straight to the viewer's served URL, without resolving /user/me first.
        navigationHrefs={{
          ...navigationHrefs,
          // Native (9e9bee8c0): the profile is the effective actor's served URL, never a fabricated /user/me; My
          // account is the user-account route, so only a user actor has it; the bell is a button, never a link to Home.
          profile: actor?.url ?? undefined,
          account: actor?.actorType === 'user' ? navigationHrefs.account : undefined,
          notifications: undefined,
        }}
        isAdmin={isAdmin}
        pendingInvitationsCount={pendingInvitationsCount}
        platformNavigationItems={platformNavigationItems}
        currentPath={currentPath}
        logoSrc={platformLogoSrc(toPlatformLogoId(foundation.data?.config?.logo))}
        unreadNotificationsCount={inbox?.unread}
        unreadMessagesCount={unreadMessagesCount}
        incomingCallLabel={incomingCallLabel}
        languages={languages}
        currentLanguage={currentLanguage}
        breadcrumbs={
          breadcrumbItems?.length ? (
            <>
              <BreadcrumbsTrail items={breadcrumbItems} />
              <MobileBreadcrumbs items={breadcrumbItems} homeHref={navigationHrefs.home} />
            </>
          ) : undefined
        }
        overlayBanner={overlayBanner}
        topBanner={
          sessionStoreAlert || downNoticeVisible || secondFactorReminder.visible ? (
            <>
              {sessionStoreAlert}
              {downNoticeVisible && downNotice ? (
                <DownNoticeBanner
                  kind={downNotice.kind}
                  name={downNotice.name}
                  scheduledFor={downNotice.scheduledFor && formatNoticeDate(downNotice.scheduledFor, currentLanguage)}
                  statusHref={downNotice.href}
                  onDismiss={dismissDownNotice}
                />
              ) : null}
              {secondFactorReminder.visible && secondFactorReminder.deadline ? (
                <SecondFactorReminderBanner
                  deadline={format(secondFactorReminder.deadline, 'PPP', {
                    locale: resolveDateFnsLocale(currentLanguage),
                  })}
                  secondWayNeeded={secondFactorReminder.secondWayNeeded}
                  securityHref={secondFactorReminder.securityHref}
                  onDismiss={secondFactorReminder.dismiss}
                />
              ) : null}
            </>
          ) : undefined
        }
        fullWidth={headerFullWidth}
        onLanguageChange={handleLanguageChange}
        appearance={appearance}
        // The app stays light, so it has nothing to choose.
        onAppearanceChange={isAppMode() ? undefined : handleAppearanceChange}
        onLogout={handleLogout}
        onMessagesClick={
          messagingEnabled && !fullscreen
            ? () => {
                if (!messagingOpen) trackChatOpen('headerIcon');
                setMessagingOpen(true);
              }
            : undefined
        }
        onNotificationsClick={fullscreen ? undefined : inbox?.open}
        onPendingMembershipsClick={isAuthenticated ? handlePendingMembershipsClick : undefined}
        onHelpClick={() => setIsHelpDialogOpen(true)}
        // A full reload, like the new-version banner: it also picks up a newer client build.
        // Offered where there is no browser reload button: the store app and the installed PWA.
        onRefreshClick={
          isAppMode() || isStandaloneDisplay()
            ? // The origin is pinned: a pathname starting with '//' alone would be a protocol-relative URL.
              () => window.location.replace(window.location.origin + window.location.pathname + window.location.search)
            : undefined
        }
        onSearchClick={() => openSearch()}
        footerLinks={footerLinks}
        onCookieSettingsClick={openCookieSettings}
      >
        {children ?? <Outlet />}
      </CrdLayout>
      {userModel && (
        <Suspense fallback={null}>
          <CrdPendingMembershipsDialog />
        </Suspense>
      )}
      {/* Native (9e9bee8c0): the help dialog's chunk loads only when it opens. */}
      {isHelpDialogOpen && (
        <Suspense fallback={null}>
          <HelpDialog open={true} onClose={() => setIsHelpDialogOpen(false)} />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <CrdSearchOverlay />
      </Suspense>
      <MemoSigningReturnDialogConnector />
    </MarkdownConfigProvider>
  );
}

export function CrdLayoutWrapper({ children }: { children?: ReactNode } = {}) {
  // LanguageOfferProvider is NOT here — it is hoisted to App (corr-client-4 fix) so the
  // in-memory anonymous choice survives navigation between route groups within one session.
  return (
    <BreadcrumbsProvider>
      <BannerOverlayProvider>
        <LayoutWidthProvider>
          <SearchProvider>
            <MemoSigningReturnProvider>
              <CrdLayoutConnector>{children}</CrdLayoutConnector>
            </MemoSigningReturnProvider>
          </SearchProvider>
        </LayoutWidthProvider>
      </BannerOverlayProvider>
    </BreadcrumbsProvider>
  );
}
