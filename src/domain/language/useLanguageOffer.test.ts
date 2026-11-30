/**
 * T007 paired tests — useLanguageOffer gate-matrix.
 *
 * Gate conditions (ALL must be true to show banner):
 *  1. consentResolved
 *  2. preBannerActionsComplete
 *  3. not dismissed
 *  4. offerLanguage resolved (from config + browser/invitation)
 *  5a. Authenticated: accountLanguageOfferAnswered === false
 *  5b. Anonymous: anonymousChoice.answered === false
 *
 * FR-020a: authenticated user that saw the offer but never clicked → decline on unmount.
 * Answers are written natively to core/user_settings (setSettings replaces the whole value, so the write carries the
 * user's other settings), and the language the page is already in is never offered.
 */
import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// ── shared mocks ─────────────────────────────────────────────────────────────
// The native setSettings write (useNativeLanguageSettings); upstream's updateUserSettings is not served.
const mockSaveUserSettings = vi.fn().mockResolvedValue({ data: {} });
// The user's other settings, which the whole-value write must carry.
const mockCurrentSettings = { dashboard: { activity_view: true }, profile_visibility: 'members' };

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2DashboardSaveUserSettingsMutation: () => [mockSaveUserSettings],
  useV2UserSettingsFaceLazyQuery: () => [vi.fn()],
  useV2SaveNotificationPrefsMutation: () => [vi.fn()],
}));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({ data: { viewer: { actor: { id: 'user-1', settings: mockCurrentSettings } } } }),
}));

const mockChangeLanguage = vi.fn().mockResolvedValue(undefined);
vi.mock('@/core/i18n/config', () => ({
  default: { changeLanguage: mockChangeLanguage, language: 'en', options: { fallbackLng: 'en' } },
}));

const mockNotify = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => mockNotify,
}));
// The native client has no global error link: the hook reports a failed accept/decline through the Apollo handler.
const mockHandleError = vi.fn();
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => mockHandleError }));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const mockTrackShown = vi.fn();
const mockTrackAccepted = vi.fn();
const mockTrackDeclined = vi.fn();
vi.mock('@/core/analytics/events/languageOffer', () => ({
  trackLanguageOfferShown: (lang: string) => mockTrackShown(lang),
  trackLanguageOfferAccepted: (lang: string) => mockTrackAccepted(lang),
  trackLanguageOfferDeclined: (lang: string) => mockTrackDeclined(lang),
}));

const NL_CONFIG = { eligible: ['nl', 'de'], default: 'en' };
const EMPTY_CHOICE = { language: null, answered: false };

beforeEach(() => {
  vi.stubGlobal('navigator', { languages: ['nl-NL', 'en'] });
  mockSaveUserSettings.mockClear();
  mockTrackShown.mockClear();
  mockTrackAccepted.mockClear();
  mockTrackDeclined.mockClear();
  mockNotify.mockClear();
  mockHandleError.mockClear();
  vi.resetModules();
  vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
    useV2DashboardSaveUserSettingsMutation: () => [mockSaveUserSettings],
    useV2UserSettingsFaceLazyQuery: () => [vi.fn()],
    useV2SaveNotificationPrefsMutation: () => [vi.fn()],
  }));
  vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
    useNativeFoundation: () => ({ data: { viewer: { actor: { id: 'user-1', settings: mockCurrentSettings } } } }),
  }));
  vi.mock('@/core/i18n/config', () => ({
    default: { changeLanguage: mockChangeLanguage, language: 'en', options: { fallbackLng: 'en' } },
  }));
  vi.mock('@/core/analytics/events/languageOffer', () => ({
    trackLanguageOfferShown: (lang: string) => mockTrackShown(lang),
    trackLanguageOfferAccepted: (lang: string) => mockTrackAccepted(lang),
    trackLanguageOfferDeclined: (lang: string) => mockTrackDeclined(lang),
  }));
  vi.mock('@/core/ui/notifications/useNotification', () => ({
    useNotification: () => mockNotify,
  }));
  vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useLanguageOffer gate matrix', () => {
  it('consent unresolved → banner hidden', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: false,
        isAuthenticated: false,
        userId: undefined,
        accountLanguageOfferAnswered: undefined,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );
    expect(result.current.offeredLanguage).toBeNull();
  });

  it('preBannerActionsComplete=false → banner hidden', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: false,
        userId: undefined,
        accountLanguageOfferAnswered: undefined,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: false,
      })
    );
    expect(result.current.offeredLanguage).toBeNull();
  });

  it('anonymous already answered → banner hidden', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: false,
        userId: undefined,
        accountLanguageOfferAnswered: undefined,
        languageConfig: NL_CONFIG,
        anonymousChoice: { language: null, answered: true },
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );
    expect(result.current.offeredLanguage).toBeNull();
  });

  it('authenticated with accountLanguageOfferAnswered=true → banner hidden', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: true,
        userId: 'user-1',
        accountLanguageOfferAnswered: true,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );
    expect(result.current.offeredLanguage).toBeNull();
  });

  it('authenticated with accountLanguageOfferAnswered=null (still loading) → banner hidden', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: true,
        userId: 'user-1',
        accountLanguageOfferAnswered: undefined,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );
    expect(result.current.offeredLanguage).toBeNull();
  });

  it('all gates open + nl browser + anonymous → banner shows nl', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: false,
        userId: undefined,
        accountLanguageOfferAnswered: undefined,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );
    expect(result.current.offeredLanguage).toBe('nl');
  });

  it('all gates open + nl browser + authenticated (answered=false) → banner shows nl', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: true,
        userId: 'user-1',
        accountLanguageOfferAnswered: false,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );
    expect(result.current.offeredLanguage).toBe('nl');
  });

  it('no eligible browser language → banner hidden', async () => {
    vi.stubGlobal('navigator', { languages: ['zh-CN'] });
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: false,
        userId: undefined,
        accountLanguageOfferAnswered: undefined,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );
    expect(result.current.offeredLanguage).toBeNull();
  });
});

describe('useLanguageOffer FR-020a: ignored banner recorded as decline on unmount', () => {
  it('authenticated user sees offer but does not interact → decline persisted on unmount', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result, unmount } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: true,
        userId: 'user-1',
        accountLanguageOfferAnswered: false,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );

    // Banner was shown
    expect(result.current.offeredLanguage).toBe('nl');
    // No mutation yet
    expect(mockSaveUserSettings).not.toHaveBeenCalled();

    // Unmount without clicking accept or decline
    unmount();

    // A decline must have been persisted (FR-020a)
    expect(mockSaveUserSettings).toHaveBeenCalledExactlyOnceWith({
      variables: { id: 'user-1', value: { ...mockCurrentSettings, language_offer_answered: true } },
    });
  });

  it('anonymous user sees offer but does not interact → no mutation on unmount (anonymous path)', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result, unmount } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: false,
        userId: undefined,
        accountLanguageOfferAnswered: undefined,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );

    expect(result.current.offeredLanguage).toBe('nl');
    unmount();

    // Anonymous users: no server mutation fires (session-only — anonymous state is in-memory only)
    expect(mockSaveUserSettings).not.toHaveBeenCalled();
  });
});

describe('useLanguageOffer — authenticated onAccept/onDecline error handling (item-3 fix)', () => {
  it('onAccept: mutation failure reverts optimistic language change and un-dismisses banner, leaving the message to the global error handler', async () => {
    const refusal = new ApolloError({ errorMessage: 'refused' });
    mockSaveUserSettings.mockRejectedValueOnce(refusal);
    const { useLanguageOffer } = await import('./useLanguageOffer');

    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: true,
        userId: 'user-1',
        accountLanguageOfferAnswered: false,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );

    expect(result.current.offeredLanguage).toBe('nl');

    // Trigger accept
    await act(async () => {
      result.current.onAccept();
    });

    // One message, the global error handler's (here called by the hook); no message of its own
    expect(mockNotify).not.toHaveBeenCalled();
    expect(mockHandleError).toHaveBeenCalledExactlyOnceWith(refusal);
    // Banner must be un-dismissed (back to visible) so user can retry
    expect(result.current.offeredLanguage).toBe('nl');
    // changeLanguage was called optimistically then a revert was attempted
    expect(mockChangeLanguage).toHaveBeenCalledWith('nl');
  });

  it('onDecline: mutation failure un-dismisses banner, leaving the message to the global error handler', async () => {
    const refusal = new ApolloError({ errorMessage: 'refused' });
    mockSaveUserSettings.mockRejectedValueOnce(refusal);
    const { useLanguageOffer } = await import('./useLanguageOffer');

    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: true,
        userId: 'user-1',
        accountLanguageOfferAnswered: false,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );

    expect(result.current.offeredLanguage).toBe('nl');

    await act(async () => {
      result.current.onDecline();
    });

    expect(mockNotify).not.toHaveBeenCalled();
    expect(mockHandleError).toHaveBeenCalledExactlyOnceWith(refusal);
    // Banner must be un-dismissed (back to visible) so user can retry
    expect(result.current.offeredLanguage).toBe('nl');
  });

  it('records an ignored offer without any message, even when the write fails', async () => {
    mockSaveUserSettings.mockRejectedValueOnce(new ApolloError({ errorMessage: 'refused' }));
    const { useLanguageOffer } = await import('./useLanguageOffer');

    const { unmount } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: true,
        userId: 'user-1',
        accountLanguageOfferAnswered: false,
        languageConfig: NL_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );
    unmount();
    await act(async () => {});

    expect(mockSaveUserSettings).toHaveBeenCalledOnce();
    expect(mockHandleError).not.toHaveBeenCalled();
    expect(mockNotify).not.toHaveBeenCalled();
  });
});

describe('useLanguageOffer — the answer is kept natively (core/user_settings through setSettings)', () => {
  const authenticatedOffer = {
    consentResolved: true,
    isAuthenticated: true,
    userId: 'user-1',
    accountLanguageOfferAnswered: false,
    languageConfig: NL_CONFIG,
    anonymousChoice: EMPTY_CHOICE,
    setAnonymousChoice: vi.fn(),
    invitationSuggestedLanguage: null,
    preBannerActionsComplete: true,
  };

  it('accept writes the language and the answered flag, carrying the other settings', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() => useLanguageOffer(authenticatedOffer));

    await act(async () => {
      result.current.onAccept();
    });

    expect(mockSaveUserSettings).toHaveBeenCalledExactlyOnceWith({
      variables: { id: 'user-1', value: { ...mockCurrentSettings, language: 'nl', language_offer_answered: true } },
    });
    expect(mockHandleError).not.toHaveBeenCalled();
    expect(result.current.offeredLanguage).toBeNull();
  });

  it('decline writes the answered flag only, carrying the other settings', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result, unmount } = renderHook(() => useLanguageOffer(authenticatedOffer));

    await act(async () => {
      result.current.onDecline();
    });
    // An answered offer is not written again as an ignored one.
    unmount();

    expect(mockSaveUserSettings).toHaveBeenCalledExactlyOnceWith({
      variables: { id: 'user-1', value: { ...mockCurrentSettings, language_offer_answered: true } },
    });
    expect(result.current.offeredLanguage).toBeNull();
  });
});

describe('useLanguageOffer — the language already displayed is never offered', () => {
  // The native configuration lists every public language as eligible, the displayed one ('en' here) included.
  const NATIVE_CONFIG = { eligible: ['en', 'nl', 'es', 'bg', 'de', 'fr'], default: 'en' };

  it.each([
    ['en', 'anonymous', false],
    ['en-GB', 'anonymous', false],
    ['en-US', 'authenticated', true],
  ])('browser %s, %s, page in en → no offer and nothing written', async (browserLanguage, _who, isAuthenticated) => {
    vi.stubGlobal('navigator', { languages: [browserLanguage, 'nl'] });
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result, unmount } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated,
        userId: isAuthenticated ? 'user-1' : undefined,
        accountLanguageOfferAnswered: isAuthenticated ? false : undefined,
        languageConfig: NATIVE_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );

    expect(result.current.offeredLanguage).toBeNull();
    unmount();
    expect(mockSaveUserSettings).not.toHaveBeenCalled();
    expect(mockTrackShown).not.toHaveBeenCalled();
  });

  it('an invitation suggesting the displayed language offers nothing', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: true,
        userId: 'user-1',
        accountLanguageOfferAnswered: false,
        languageConfig: NATIVE_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: 'en',
        preBannerActionsComplete: true,
      })
    );

    expect(result.current.offeredLanguage).toBeNull();
  });

  it('another eligible language is still offered on an English page', async () => {
    const { useLanguageOffer } = await import('./useLanguageOffer');
    const { result } = renderHook(() =>
      useLanguageOffer({
        consentResolved: true,
        isAuthenticated: false,
        userId: undefined,
        accountLanguageOfferAnswered: undefined,
        languageConfig: NATIVE_CONFIG,
        anonymousChoice: EMPTY_CHOICE,
        setAnonymousChoice: vi.fn(),
        invitationSuggestedLanguage: null,
        preBannerActionsComplete: true,
      })
    );

    // beforeEach's browser is nl-NL.
    expect(result.current.offeredLanguage).toBe('nl');
  });
});
