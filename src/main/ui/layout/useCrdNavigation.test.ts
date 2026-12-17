import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const changeLanguage = vi.fn();
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage } }),
}));
vi.mock('react-router-dom', () => ({
  useLocation: () => ({ pathname: '/spaces', search: '?view=all', hash: '#cards' }),
}));
vi.mock('@/core/i18n/config', () => ({ supportedLngs: ['en', 'nl'] }));
// The legacy client is never used: the header's choice is stored natively.
const currentUser = vi.hoisted(() => ({
  value: { isAuthenticated: false, userModel: undefined } as {
    isAuthenticated: boolean;
    userModel: { id: string } | undefined;
  },
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => currentUser.value,
}));
const saveLanguageSettings = vi.fn();
vi.mock('@/domain/language/useNativeLanguageSettings', () => ({
  useNativeLanguageSettings: () => saveLanguageSettings,
}));
const handleError = vi.fn();
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));
vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => {
    return {
      language: { eligible: ['nl', 'en'], default: 'nl' },
      locations: {
        domain: 'platform.test',
        terms: 'https://platform.test/terms',
        privacy: 'https://platform.test/privacy',
      },
    };
  },
}));

import { useCrdNavigation } from './useCrdNavigation';

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  currentUser.value = { isAuthenticated: false, userModel: undefined };
});
describe('increment1 local navigation boundary', () => {
  it.each([
    ['hub.platform.test', 'https://platform.test'],
    ['platform.test', ''],
  ])('uses the platform auth URLs on %s', (hostname, origin) => {
    vi.stubEnv('MODE', 'production');
    vi.stubGlobal('location', { hostname, protocol: 'https:' });
    const { result } = renderHook(useCrdNavigation);

    expect(result.current.navigationHrefs.login).toBe(
      `${origin}/api/auth/oidc/login?returnTo=%2Fspaces%3Fview%3Dall%23cards`
    );
    expect(result.current.navigationHrefs.logout).toBe(`${origin}/logout`);
  });

  it('uses the real same-origin BFF login with the issued return path and does not assert a viewer', () => {
    const { result } = renderHook(useCrdNavigation);
    expect(result.current.navigationHrefs.login).toBe('/api/auth/oidc/login?returnTo=%2Fspaces%3Fview%3Dall%23cards');
    expect(result.current.platformNavigationItems.map(item => item.href)).toEqual([
      '/innovation-library',
      '/forum',
      '/spaces',
      '/docs',
    ]);
    expect(result.current.footerLinks).toEqual({
      thirdPartyLicenses: '/third-party-licenses.html',
      thirdPartyLicensesInDialog: false,
      terms: 'https://platform.test/terms',
      privacy: 'https://platform.test/privacy',
      security: undefined,
      about: undefined,
    });
    expect('authenticated' in result.current).toBe(false);
  });
  it('changes only the display language for a visitor without an account', async () => {
    const { result } = renderHook(useCrdNavigation);
    await act(() => result.current.handleLanguageChange('nl'));
    expect(changeLanguage).toHaveBeenCalledWith('nl');
    expect(saveLanguageSettings).not.toHaveBeenCalled();
    expect(result.current.languages.map(language => language.code)).toEqual(['nl', 'en']);
  });

  it("stores a signed-in user's choice natively, answering the offer, then shows it", async () => {
    currentUser.value = { isAuthenticated: true, userModel: { id: 'user-1' } };
    saveLanguageSettings.mockResolvedValue(undefined);
    const { result } = renderHook(useCrdNavigation);

    await act(() => result.current.handleLanguageChange('nl'));

    expect(saveLanguageSettings).toHaveBeenCalledExactlyOnceWith('user-1', {
      language: 'nl',
      language_offer_answered: true,
    });
    expect(changeLanguage).toHaveBeenCalledWith('nl');
    expect(handleError).not.toHaveBeenCalled();
  });

  it('keeps the display language and reports a refused save once', async () => {
    currentUser.value = { isAuthenticated: true, userModel: { id: 'user-1' } };
    const refusal = new Error('refused');
    saveLanguageSettings.mockRejectedValue(refusal);
    const { result } = renderHook(useCrdNavigation);

    await act(() => result.current.handleLanguageChange('nl'));

    expect(changeLanguage).not.toHaveBeenCalled();
    expect(handleError).toHaveBeenCalledExactlyOnceWith(refusal);
  });
});
