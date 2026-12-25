import { Bell, LayoutGrid, MessageCircle, PhoneCall, Search } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlkemioLogo } from '@/crd/components/common/AlkemioLogo';
import { useMediaQuery } from '@/crd/hooks/useMediaQuery';
import { HeaderLink } from '@/crd/layouts/components/HeaderLink';
import { PlatformNavigationMenu } from '@/crd/layouts/components/PlatformNavigationMenu';
import { UserMenu } from '@/crd/layouts/components/UserMenu';
import type {
  CrdAppearance,
  CrdAuthenticationState,
  CrdLanguageOption,
  CrdNavigationHrefs,
  CrdPlatformNavigationItem,
  CrdUserInfo,
} from '@/crd/layouts/types';
import { contentColumnClass } from '@/crd/lib/contentColumn';
import { cn } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';

type HeaderIconButtonProps = {
  onClick?: () => void;
  href?: string;
  ariaLabel: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
};

/** Phones only: a 44px tap target, the same as the avatar's, and a 20px icon. `!` beats the Button's default icon size. */
const PHONE_ICON_BUTTON = 'max-md:size-11 max-md:[&_svg]:size-5!';

function HeaderIconButton({ onClick, href, ariaLabel, icon, badge }: HeaderIconButtonProps) {
  if (onClick) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className={cn('relative text-muted-foreground', PHONE_ICON_BUTTON)}
        aria-label={ariaLabel}
        onClick={onClick}
      >
        {icon}
        {badge}
      </Button>
    );
  }
  if (!href)
    return (
      <Button variant="ghost" size="icon" disabled={true} aria-label={ariaLabel}>
        {icon}
      </Button>
    );
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn('relative text-muted-foreground', PHONE_ICON_BUTTON)}
      aria-label={ariaLabel}
      asChild={true}
    >
      <HeaderLink href={href}>
        {icon}
        {badge}
      </HeaderLink>
    </Button>
  );
}

type HeaderProps = {
  user?: CrdUserInfo;
  authenticated?: CrdAuthenticationState;
  navigationHrefs: CrdNavigationHrefs;
  isAdmin?: boolean;
  pendingInvitationsCount?: number;
  platformNavigationItems?: CrdPlatformNavigationItem[];
  currentPath?: string;
  unreadNotificationsCount?: number;
  unreadMessagesCount?: number;
  /** Someone is calling (e.g. "Maria is calling you"): the messages icon turns into a ringing phone named after it. */
  incomingCallLabel?: string;
  languages?: CrdLanguageOption[];
  currentLanguage?: string;
  breadcrumbs?: ReactNode;
  onLogout?: () => void;
  onMessagesClick?: () => void;
  onNotificationsClick?: () => void;
  onSearchClick?: () => void;
  onPendingMembershipsClick?: () => void;
  onHelpClick?: () => void;
  onRefreshClick?: () => void;
  onLanguageChange?: (code: string) => void;
  appearance?: CrdAppearance;
  onAppearanceChange?: (appearance: CrdAppearance) => void;
  showGridToggle?: boolean;
  /**
   * When true the header's inner content group fills all 12 grid columns
   * instead of the default `lg:col-start-2 lg:col-span-10` inset, keeping it
   * aligned with a full-width `SpaceShell` body.
   */
  fullWidth?: boolean;
  /**
   * When true the header renders transparently at the top of the page so a
   * banner image below shows through. The left and right element groups get
   * a frosted-glass pill background so they remain legible. After the user
   * scrolls past the banner zone (~120px) the header fades back to the solid
   * background. Default: false.
   */
  overlayBanner?: boolean;
  /** A seasonal artwork shown instead of the standard logo; it grows on hover and keyboard focus. Default: none. */
  logoSrc?: string;
  className?: string;
};

// Threshold at which an overlaying header fades from transparent to solid.
// Matches the prototype's heuristic — far enough that the banner has clearly
// started scrolling out of view, close enough that the legibility hand-off
// happens before the banner fully clears the viewport.
const OVERLAY_SCROLL_THRESHOLD = 120;

export function Header({
  user,
  authenticated,
  navigationHrefs,
  isAdmin,
  pendingInvitationsCount,
  platformNavigationItems,
  currentPath,
  unreadNotificationsCount,
  unreadMessagesCount,
  incomingCallLabel,
  languages,
  currentLanguage,
  breadcrumbs,
  onLogout,
  onMessagesClick,
  onNotificationsClick,
  onSearchClick,
  onPendingMembershipsClick,
  onHelpClick,
  onRefreshClick,
  onLanguageChange,
  appearance,
  onAppearanceChange,
  showGridToggle,
  fullWidth = false,
  overlayBanner = false,
  logoSrc,
  className,
}: HeaderProps) {
  const { t } = useTranslation('crd-layout');
  const isDesktop = useMediaQuery('(min-width: 768px)');
  // On phones the profile menu lists the apps items, so the grid icon goes. Signed-out visitors have no profile menu.
  const appsInProfileMenu = !isDesktop && authenticated && Boolean(user);
  const [scrolledPastBanner, setScrolledPastBanner] = useState(false);

  useEffect(() => {
    if (!overlayBanner) {
      setScrolledPastBanner(false);
      return;
    }
    const onScroll = () => setScrolledPastBanner(window.scrollY > OVERLAY_SCROLL_THRESHOLD);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [overlayBanner]);

  const isTransparent = overlayBanner && !scrolledPastBanner;
  // Only the pill's paint toggles; its padding is always on (see the groups below) so the
  // header contents never move on a banner-overlay / scroll transition.
  const pillClasses = isTransparent ? 'bg-white/75 dark:bg-background/95 backdrop-blur-md rounded-lg' : undefined;

  return (
    <header
      className={cn(
        'h-16 sticky top-0 z-50 transition-colors duration-300',
        isTransparent ? 'bg-transparent border-b border-transparent' : 'border-b border-border bg-background',
        className
      )}
    >
      {/* Inner grid — left and right groups sit in the inner content band
          (`lg:col-start-2 / lg:col-span-10`), matching `SpaceShell`'s body width.
          A small `lg:px-3` keeps the logo / icon row from sitting flush against
          the inset banner edges below. */}
      <div className="w-full h-full px-2 md:px-8">
        <div className="grid grid-cols-12 gap-6 h-full">
          <div
            className={cn(
              'col-span-12 flex items-center justify-between h-full lg:px-3',
              contentColumnClass(fullWidth)
            )}
          >
            {/* Left: Logo + breadcrumbs. The pill padding (`px-3 py-1`) is unconditional: toggling
                it with the pill moved the contents 12px sideways / 8px down on every transition. */}
            {/* `lg:-ml-6` cancels the 12px `lg:px-3` + 12px pill `md:px-3` so the logo slot sits on the content
                column on every page; the dashboard's side-menu icons sit further in (product#2230). */}
            <div
              className={cn(
                'flex items-center gap-2 md:gap-4 min-w-0 px-1 md:px-3 py-1',
                currentPath === navigationHrefs.home ? 'lg:-ml-[17px]' : 'lg:-ml-6',
                pillClasses
              )}
            >
              <HeaderLink
                href={navigationHrefs.home}
                className="group flex items-center justify-center shrink-0 max-md:size-11"
                aria-label={t('header.home')}
              >
                {logoSrc ? (
                  <img
                    src={logoSrc}
                    alt=""
                    className="size-8 object-contain relative z-10 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:group-hover:scale-150 motion-safe:group-focus-visible:scale-150"
                  />
                ) : (
                  <AlkemioLogo variant="shapes" className="w-8 h-8" />
                )}
              </HeaderLink>
              {breadcrumbs && <div className="min-w-0">{breadcrumbs}</div>}
            </div>

            {/* Right: icon row — same unconditional pill padding as the left group. */}
            <nav aria-label={t('header.menu')} className={cn('flex items-center gap-1 px-1 md:px-3 py-1', pillClasses)}>
              <HeaderIconButton
                onClick={onSearchClick}
                ariaLabel={t('header.search')}
                icon={<Search aria-hidden="true" className="w-5 h-5" />}
              />

              {authenticated === true && user && (onMessagesClick || navigationHrefs.messages) && (
                <HeaderIconButton
                  onClick={onMessagesClick}
                  href={navigationHrefs.messages}
                  ariaLabel={incomingCallLabel ? `${incomingCallLabel}. ${t('header.messages')}` : t('header.messages')}
                  icon={
                    incomingCallLabel ? (
                      <PhoneCall
                        aria-hidden="true"
                        data-testid="header-call-ringing"
                        className="w-5 h-5 text-success motion-safe:animate-[chatCallRing_2s_ease-in-out_infinite]"
                      />
                    ) : (
                      <MessageCircle aria-hidden="true" className="w-5 h-5" />
                    )
                  }
                  badge={
                    typeof unreadMessagesCount === 'number' && unreadMessagesCount > 0 ? (
                      <>
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-destructive border border-background" />
                        <span className="sr-only">{t('header.unreadMessages', { count: unreadMessagesCount })}</span>
                      </>
                    ) : undefined
                  }
                />
              )}

              {authenticated === true && user && (onNotificationsClick || navigationHrefs.notifications) && (
                <HeaderIconButton
                  onClick={onNotificationsClick}
                  href={navigationHrefs.notifications}
                  ariaLabel={t('header.notifications')}
                  icon={<Bell aria-hidden="true" className="w-5 h-5" />}
                  badge={
                    typeof unreadNotificationsCount === 'number' && unreadNotificationsCount > 0 ? (
                      <>
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-destructive border border-background" />
                        <span className="sr-only">
                          {t('header.unreadNotifications', { count: unreadNotificationsCount })}
                        </span>
                      </>
                    ) : undefined
                  }
                />
              )}

              {platformNavigationItems && platformNavigationItems.length > 0 ? (
                !appsInProfileMenu && (
                  <PlatformNavigationMenu items={platformNavigationItems} currentPath={currentPath} />
                )
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn('text-muted-foreground', PHONE_ICON_BUTTON)}
                  aria-label={t('header.spaces')}
                  asChild={true}
                >
                  <HeaderLink href={navigationHrefs.spaces}>
                    <LayoutGrid aria-hidden="true" className="w-5 h-5" />
                  </HeaderLink>
                </Button>
              )}

              <div className={cn('h-6 w-px hidden md:block', isTransparent ? 'bg-foreground/20' : 'bg-border')} />

              {authenticated === 'loading' ? (
                <output>{t('loading', { ns: 'crd-common' })}</output>
              ) : authenticated === 'unavailable' ? null : authenticated && !user ? (
                <Button variant="ghost" size="sm" onClick={onLogout} disabled={!onLogout}>
                  {t('header.logout')}
                </Button>
              ) : authenticated === undefined ? (
                <>
                  <Button variant="ghost" size="sm" asChild={true}>
                    <a href={navigationHrefs.login}>{t('header.login')}</a>
                  </Button>
                  {onLogout && (
                    <Button variant="ghost" size="sm" onClick={onLogout}>
                      {t('header.logout')}
                    </Button>
                  )}
                </>
              ) : (
                <UserMenu
                  user={user}
                  authenticated={authenticated}
                  navigationHrefs={navigationHrefs}
                  isAdmin={isAdmin}
                  pendingInvitationsCount={pendingInvitationsCount}
                  platformNavigationItems={platformNavigationItems}
                  languages={languages}
                  currentLanguage={currentLanguage}
                  onLogout={onLogout}
                  onPendingMembershipsClick={onPendingMembershipsClick}
                  onHelpClick={onHelpClick}
                  onRefreshClick={onRefreshClick}
                  onLanguageChange={onLanguageChange}
                  appearance={appearance}
                  onAppearanceChange={onAppearanceChange}
                  showGridToggle={showGridToggle}
                />
              )}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
