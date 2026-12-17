import type { ApolloError } from '@apollo/client';
import { BookOpen, Compass, Lightbulb, MessageCircle } from 'lucide-react';
import { createElement } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { isAppMode } from '@/core/appMode/isAppMode';
import { AUTH_LOGOUT_PATH, OIDC_LOGIN_PATH } from '@/core/auth/authentication/constants/authentication.constants';
import { supportedLngs } from '@/core/i18n/config';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { useNativeLanguageSettings } from '@/domain/language/useNativeLanguageSettings';
import { useConfig } from '@/domain/platform/config/useConfig';
import { ROUTE_HOME, ROUTE_USER_ME } from '@/domain/platform/routes/constants';
import { TopLevelRoutePath } from '@/main/routing/TopLevelRoutePath';
import { absolutiseToMainDomain, buildUserAccountUrl } from '@/main/routing/urlBuilders';

const STATIC_NAVIGATION_HREFS = {
  home: ROUTE_HOME,
  spaces: `/${TopLevelRoutePath.Spaces}`,
  notifications: ROUTE_HOME,
  profile: ROUTE_USER_ME,
  account: buildUserAccountUrl(ROUTE_USER_ME),
  admin: `/${TopLevelRoutePath.Admin}`,
};

export function useCrdNavigation() {
  const { t, i18n } = useTranslation();
  const { pathname, search, hash } = useLocation();
  const returnTo = new URLSearchParams({ returnTo: pathname + search + hash }).toString();
  const { language, locations } = useConfig();
  const canonicalDomain = locations?.domain;
  const { userModel, isAuthenticated } = useCurrentUserContext();
  const saveLanguageSettings = useNativeLanguageSettings();
  // The native client has no global error link: a failed save is reported here, with the server's reason.
  const handleError = useApolloErrorHandler();

  // When the visitor is on a hub subdomain (e.g. `acme.alkemio.org`), every
  // top-nav / platform link must hop them off the subdomain back to the main
  // domain. `absolutiseToMainDomain` is a no-op on dev and on the canonical
  // host — it only prepends `<protocol>//<canonical-domain>` when we're on a
  // sub-host of the canonical domain in production.
  const absolutise = (path: string) => absolutiseToMainDomain(path, canonicalDomain);

  const navigationHrefs = {
    home: absolutise(STATIC_NAVIGATION_HREFS.home),
    spaces: absolutise(STATIC_NAVIGATION_HREFS.spaces),
    notifications: absolutise(STATIC_NAVIGATION_HREFS.notifications),
    profile: absolutise(STATIC_NAVIGATION_HREFS.profile),
    account: absolutise(STATIC_NAVIGATION_HREFS.account),
    admin: absolutise(STATIC_NAVIGATION_HREFS.admin),
    login: absolutise(`${OIDC_LOGIN_PATH}?${returnTo}`),
    logout: absolutise(AUTH_LOGOUT_PATH),
  };

  const footerLinks = {
    // a static file every build writes (vite.third-party-licenses.mjs), not a platform-configured location
    thirdPartyLicenses: '/third-party-licenses.html',
    // the store app and the installed PWA have no tabs and no back control: a new tab is a dead end there
    thirdPartyLicensesInDialog: isAppMode() || window.matchMedia?.('(display-mode: standalone)').matches === true,
    ...(locations && {
      terms: locations.terms,
      privacy: locations.privacy,
      security: locations.security,
      about: locations.about,
    }),
  };

  const languages = (language?.eligible ?? []).map(code => {
    const supported = supportedLngs.find(language => language === code);
    if (!supported) throw new Error(`The configured language ${code} has no client translations`);
    return { code, label: t(`languages.${supported}`) };
  });

  // Must persist the same way the Account Settings language dropdown does
  // (CrdUserSettingsTab.tsx's onLanguageChange) — otherwise a pick made here
  // is lost on refresh and never counts as "having chosen a language" for the
  // offer-banner gate (FR-023 of 029-detect-signup-language).
  // Native: core/user_settings through setSettings (useNativeLanguageSettings); the native settings document latches
  // nothing itself, so the answered flag is written with the language.
  const handleLanguageChange = async (code: string) => {
    if (!isAuthenticated || !userModel?.id) {
      // No account to persist to (guest/anonymous) — display-only, as before.
      void i18n.changeLanguage(code);
      return;
    }
    try {
      await saveLanguageSettings(userModel.id, { language: code, language_offer_answered: true });
      void i18n.changeLanguage(code);
    } catch (error) {
      // The display language stays.
      handleError(error as ApolloError);
    }
  };

  const platformNavigationItems = [
    {
      icon: createElement(Lightbulb, { className: 'h-4 w-4' }),
      label: t('pages.innovationLibrary.fullName'),
      href: absolutise(`/${TopLevelRoutePath.InnovationLibrary}`),
    },
    {
      icon: createElement(MessageCircle, { className: 'h-4 w-4' }),
      label: t('pages.forum.fullName'),
      href: absolutise(`/${TopLevelRoutePath.Forum}`),
    },
    {
      icon: createElement(Compass, { className: 'h-4 w-4' }),
      label: t('pages.exploreSpaces.fullName'),
      href: absolutise(`/${TopLevelRoutePath.Spaces}`),
    },
    {
      icon: createElement(BookOpen, { className: 'h-4 w-4' }),
      label: t('pages.documentation.title'),
      href: absolutise(`/${TopLevelRoutePath.Docs}`),
    },
  ];

  return {
    navigationHrefs,
    footerLinks,
    languages,
    currentLanguage: i18n.language,
    currentPath: pathname,
    handleLanguageChange,
    platformNavigationItems,
  };
}
