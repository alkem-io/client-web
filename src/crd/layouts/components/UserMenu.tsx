import {
  Check,
  CircleEllipsis,
  Globe,
  Grid3X3,
  HelpCircle,
  Home,
  LogOut,
  RefreshCw,
  Settings,
  Shield,
  SunMoon,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useGridOverlay } from '@/crd/hooks/useGridOverlay';
import { useMediaQuery } from '@/crd/hooks/useMediaQuery';
import { HeaderLink } from '@/crd/layouts/components/HeaderLink';
import type {
  CrdAppearance,
  CrdLanguageOption,
  CrdNavigationHrefs,
  CrdPlatformNavigationItem,
  CrdUserInfo,
} from '@/crd/layouts/types';
import { cn } from '@/crd/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/crd/primitives/avatar';
import { Badge } from '@/crd/primitives/badge';
import { Button } from '@/crd/primitives/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';

type UserMenuProps = {
  user?: CrdUserInfo;
  authenticated: boolean;
  navigationHrefs: CrdNavigationHrefs;
  isAdmin?: boolean;
  pendingInvitationsCount?: number;
  /** The apps menu's items, also listed here on phones. Not rendered from the `md` breakpoint up. */
  platformNavigationItems?: CrdPlatformNavigationItem[];
  languages?: CrdLanguageOption[];
  currentLanguage?: string;
  onLogout?: () => void;
  onPendingMembershipsClick?: () => void;
  onHelpClick?: () => void;
  /** Reloads the data of the current view. Passed only in the store app, where the browser has no reload. */
  onRefreshClick?: () => void;
  onLanguageChange?: (code: string) => void;
  appearance?: CrdAppearance;
  /** Without it the menu has no Appearance entry. */
  onAppearanceChange?: (appearance: CrdAppearance) => void;
  showGridToggle?: boolean;
  showBetaBadge?: boolean;
};

/** Phones only: at least a 48px tap target for every row, including the sub-menus'. */
const PHONE_ROW_HEIGHT = 'max-md:[&_[role=menuitem]]:min-h-12 max-md:[&_[role=menuitemradio]]:min-h-12';

export function UserMenu({
  user,
  authenticated,
  navigationHrefs,
  isAdmin,
  pendingInvitationsCount,
  platformNavigationItems,
  languages,
  currentLanguage,
  onLogout,
  onPendingMembershipsClick,
  onHelpClick,
  onRefreshClick,
  onLanguageChange,
  appearance,
  onAppearanceChange,
  showGridToggle,
  showBetaBadge,
}: UserMenuProps) {
  const { t } = useTranslation('crd-layout');
  const { isVisible: isGridVisible, toggle: toggleGrid } = useGridOverlay();
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const appearanceLabels: Record<CrdAppearance, string> = {
    light: t('header.appearanceLight'),
    dark: t('header.appearanceDark'),
    system: t('header.appearanceSystem'),
  };
  const currentLanguageLabel = languages?.find(l => currentLanguage?.startsWith(l.code))?.label;

  if (!authenticated || !user) {
    return (
      <Button variant="ghost" size="sm" className="max-md:h-11" asChild={true}>
        <a href={navigationHrefs.login}>{t('header.login')}</a>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-full">
        <div className="relative p-1.5 rounded-full hover:bg-accent/50 transition-colors cursor-pointer">
          <Avatar className="h-8 w-8 border border-border">
            <AvatarImage src={user.avatarUrl} alt={user.name} />
            <AvatarFallback className="bg-primary/10 text-primary text-caption">{user.initials}</AvatarFallback>
          </Avatar>
          {/* No consumer passes this today: the badge is kept for a possible beta-tester-only reveal. */}
          {showBetaBadge && (
            <Badge
              variant="secondary"
              className="absolute -bottom-1 -right-1 px-1 py-0 h-4 border border-border text-badge leading-[14px]"
            >
              {t('header.beta')}
            </Badge>
          )}
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={cn('w-56', PHONE_ROW_HEIGHT)}>
        {/* User identity */}
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-0.5">
            <span className="text-card-title">{user.name}</span>
            <UserMenuRoles roles={user.roles ?? (user.role ? [user.role] : [])} />
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* Navigation items */}
        <DropdownMenuItem asChild={true}>
          <HeaderLink href={navigationHrefs.home} className="cursor-pointer">
            <Home aria-hidden="true" className="mr-2 h-4 w-4" />
            <span>{t('header.dashboard')}</span>
          </HeaderLink>
        </DropdownMenuItem>
        {navigationHrefs.profile && (
          <DropdownMenuItem asChild={true}>
            <HeaderLink href={navigationHrefs.profile} className="cursor-pointer">
              <User aria-hidden="true" className="mr-2 h-4 w-4" />
              <span>{t('header.profile')}</span>
            </HeaderLink>
          </DropdownMenuItem>
        )}
        {navigationHrefs.account && (
          <DropdownMenuItem asChild={true}>
            <HeaderLink href={navigationHrefs.account} className="cursor-pointer">
              <Settings aria-hidden="true" className="mr-2 h-4 w-4" />
              <span>{t('header.myAccount')}</span>
            </HeaderLink>
          </DropdownMenuItem>
        )}

        {/* Pending memberships */}
        {onPendingMembershipsClick && (
          <DropdownMenuItem onClick={onPendingMembershipsClick} className="cursor-pointer">
            <CircleEllipsis aria-hidden="true" className="mr-2 h-4 w-4" />
            <span>{t('header.pendingMemberships')}</span>
            {typeof pendingInvitationsCount === 'number' && pendingInvitationsCount > 0 && (
              <Badge className="ml-auto text-badge px-1.5 h-[18px] bg-primary text-primary-foreground rounded-full">
                {pendingInvitationsCount}
              </Badge>
            )}
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        {/* Admin */}
        {isAdmin && (
          <DropdownMenuItem asChild={true}>
            <HeaderLink href={navigationHrefs.admin} className="cursor-pointer">
              <Shield aria-hidden="true" className="mr-2 h-4 w-4" />
              <span>{t('header.administration')}</span>
            </HeaderLink>
          </DropdownMenuItem>
        )}

        {/* Language sub-menu */}
        {languages && languages.length > 0 && onLanguageChange && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="cursor-pointer">
              <Globe aria-hidden="true" className="mr-2 h-4 w-4" />
              <span>{t('header.changeLanguage')}</span>
              {currentLanguageLabel && (
                <span className="ml-auto text-caption text-muted-foreground">{currentLanguageLabel}</span>
              )}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent
              className={cn('max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto', PHONE_ROW_HEIGHT)}
            >
              {languages.map(lang => (
                <DropdownMenuItem
                  key={lang.code}
                  onClick={() => onLanguageChange(lang.code)}
                  className={cn('cursor-pointer', currentLanguage?.startsWith(lang.code) && 'bg-accent')}
                >
                  <span className="text-control">{lang.label}</span>
                  {currentLanguage?.startsWith(lang.code) && (
                    <Check aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-primary" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}

        {/* Appearance sub-menu */}
        {appearance && onAppearanceChange && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="cursor-pointer">
              <SunMoon aria-hidden="true" className="mr-2 h-4 w-4" />
              <span>{t('header.appearance')}</span>
              <span className="ml-auto text-caption text-muted-foreground">{appearanceLabels[appearance]}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className={PHONE_ROW_HEIGHT}>
              <DropdownMenuRadioGroup
                value={appearance}
                onValueChange={value => onAppearanceChange(value as CrdAppearance)}
              >
                {Object.entries(appearanceLabels).map(([value, label]) => (
                  <DropdownMenuRadioItem key={value} value={value} className="cursor-pointer">
                    {label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}

        {/* Grid overlay toggle — only in standalone demo app */}
        {showGridToggle && (
          <DropdownMenuItem onClick={toggleGrid} className="cursor-pointer">
            <Grid3X3 aria-hidden="true" className="mr-2 h-4 w-4" />
            <span>{isGridVisible ? t('header.hideGrid') : t('header.showGrid')}</span>
          </DropdownMenuItem>
        )}

        {/* Help */}
        {onHelpClick && (
          <DropdownMenuItem onClick={onHelpClick} className="cursor-pointer">
            <HelpCircle aria-hidden="true" className="mr-2 h-4 w-4" />
            <span>{t('header.getHelp')}</span>
          </DropdownMenuItem>
        )}

        {/* Refresh — the single-pointer alternative to pull to refresh */}
        {onRefreshClick && (
          <DropdownMenuItem onClick={onRefreshClick} className="cursor-pointer">
            <RefreshCw aria-hidden="true" className="mr-2 h-4 w-4" />
            <span>{t('header.refresh')}</span>
          </DropdownMenuItem>
        )}

        {(isAdmin ||
          onHelpClick ||
          onRefreshClick ||
          showGridToggle ||
          (appearance && onAppearanceChange) ||
          (languages && languages.length > 0 && onLanguageChange)) && <DropdownMenuSeparator />}

        {/* Apps menu items — phones only; not rendered on desktop so hidden rows can't catch Radix's typeahead */}
        {!isDesktop && platformNavigationItems && platformNavigationItems.length > 0 && (
          <>
            {platformNavigationItems.map(item => (
              <DropdownMenuItem key={item.href} asChild={true}>
                <HeaderLink href={item.href} className="cursor-pointer">
                  <span aria-hidden="true" className="mr-2 flex">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </HeaderLink>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
          </>
        )}

        {/* Logout */}
        <DropdownMenuItem className="text-destructive focus:text-destructive cursor-pointer" onClick={onLogout}>
          <LogOut aria-hidden="true" className="mr-2 h-4 w-4" />
          <span>{t('header.logout')}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type UserMenuRolesProps = {
  /** Platform role labels, most-privileged first (see `useCrdUser`). */
  roles: string[];
};

/**
 * The caption under the user's name in the avatar menu.
 *
 * Strongest role as the label, "+N" for the rest. The menu is 224px wide and
 * the labels are long ("Platform Content Full Access"), so listing every role
 * inline is not an option; the full precedence-ordered list is exposed through
 * `title` (hover) and a screen-reader-only expansion of the "+N" instead, so a
 * holder of several roles is never silently collapsed to one.
 */
export function UserMenuRoles({ roles }: UserMenuRolesProps) {
  if (roles.length === 0) return null;

  const [strongest, ...rest] = roles;
  const all = rest.length > 0 ? roles.join(', ') : undefined;

  return (
    <span className="text-label uppercase text-muted-foreground" title={all}>
      {strongest}
      {rest.length > 0 && (
        <>
          <span aria-hidden="true" className="ml-1 normal-case text-muted-foreground/70">
            +{rest.length}
          </span>
          <span className="sr-only">, {rest.join(', ')}</span>
        </>
      )}
    </span>
  );
}
