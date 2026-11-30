/**
 * T006 paired tests: useLegacyLanguageReconciliation
 * - 'es' legacy → adopted + display applied (US2-AS4)
 * - 'en' (platform default) → no-op, offer preserved
 * - 'inContextTool' → no-op
 * - garbage/unsupported → no-op
 * - already-answered account → no-op
 * - runs at most once
 */
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The native setSettings write (useNativeLanguageSettings) replaces the whole core/user_settings value.
const mockSaveUserSettings = vi.fn().mockResolvedValue({ data: {} });
// The user's other settings, which the write must carry.
const mockCurrentSettings = { dashboard: { activity_view: true }, profile_visibility: 'members' };

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2DashboardSaveUserSettingsMutation: () => [mockSaveUserSettings],
  useV2UserSettingsFaceLazyQuery: () => [vi.fn()],
  useV2SaveNotificationPrefsMutation: () => [vi.fn()],
}));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({ data: { viewer: { actor: { id: 'user-1', settings: mockCurrentSettings } } } }),
}));

vi.mock('@/core/i18n/config', () => ({
  default: { changeLanguage: vi.fn().mockResolvedValue(undefined), language: 'en' },
  supportedLngs: ['en', 'nl', 'es', 'bg', 'de', 'fr'],
}));

type TestOpts = {
  userId: string | undefined;
  accountLanguage: string | null | undefined;
  languageOfferAnswered: boolean | undefined;
  isAuthenticated: boolean;
  /** auth still loading (defaults false — pass true to simulate in-flight session). */
  authLoading?: boolean;
  /** Convenience: sets languageConfig.default. */
  platformDefault?: string;
};

const renderWithOpts = async (opts: TestOpts) => {
  const { useLegacyLanguageReconciliation } = await import('./useLegacyLanguageReconciliation');
  const hookOpts = {
    ...opts,
    authLoading: opts.authLoading ?? false,
    languageConfig: opts.platformDefault ? { default: opts.platformDefault, eligible: [opts.platformDefault] } : null,
  };
  return renderHook(() => useLegacyLanguageReconciliation(hookOpts));
};

beforeEach(() => {
  window.localStorage.clear();
  mockSaveUserSettings.mockClear();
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
    default: { changeLanguage: vi.fn().mockResolvedValue(undefined), language: 'en' },
    supportedLngs: ['en', 'nl', 'es', 'bg', 'de', 'fr'],
  }));
});

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('useLegacyLanguageReconciliation', () => {
  it('adopts a valid legacy language != platform default (US2-AS4)', async () => {
    window.localStorage.setItem('i18nextLng', 'es');
    await renderWithOpts({
      userId: 'user-1',
      accountLanguage: null,
      languageOfferAnswered: false,
      platformDefault: 'en',
      isAuthenticated: true,
    });
    await act(async () => {});

    // The native settings document latches nothing itself, so the answered flag is written with the language.
    expect(mockSaveUserSettings).toHaveBeenCalledExactlyOnceWith({
      variables: { id: 'user-1', value: { ...mockCurrentSettings, language: 'es', language_offer_answered: true } },
    });
  });

  it('adopts the legacy language unasked, so a failed write shows nothing and still completes reconciliation', async () => {
    window.localStorage.setItem('i18nextLng', 'es');
    mockSaveUserSettings.mockRejectedValueOnce(new Error('refused'));
    const { result } = await renderWithOpts({
      userId: 'user-1',
      accountLanguage: null,
      languageOfferAnswered: false,
      platformDefault: 'en',
      isAuthenticated: true,
    });

    await act(async () => {});

    expect(mockSaveUserSettings).toHaveBeenCalledOnce();
    expect(result.current.reconcileComplete).toBe(true);
  });

  it('no-op when legacy language equals platform default (keeps offer available)', async () => {
    window.localStorage.setItem('i18nextLng', 'en');
    await renderWithOpts({
      userId: 'user-1',
      accountLanguage: null,
      languageOfferAnswered: false,
      platformDefault: 'en',
      isAuthenticated: true,
    });
    expect(mockSaveUserSettings).not.toHaveBeenCalled();
  });

  it('no-op for inContextTool legacy value', async () => {
    window.localStorage.setItem('i18nextLng', 'inContextTool');
    await renderWithOpts({
      userId: 'user-1',
      accountLanguage: null,
      languageOfferAnswered: false,
      platformDefault: 'en',
      isAuthenticated: true,
    });
    expect(mockSaveUserSettings).not.toHaveBeenCalled();
  });

  it('no-op for garbage/unsupported legacy value', async () => {
    window.localStorage.setItem('i18nextLng', 'zz-INVALID');
    await renderWithOpts({
      userId: 'user-1',
      accountLanguage: null,
      languageOfferAnswered: false,
      platformDefault: 'en',
      isAuthenticated: true,
    });
    expect(mockSaveUserSettings).not.toHaveBeenCalled();
  });

  it('no-op when account already has a language (languageOfferAnswered=true)', async () => {
    window.localStorage.setItem('i18nextLng', 'nl');
    await renderWithOpts({
      userId: 'user-1',
      accountLanguage: 'nl',
      languageOfferAnswered: true,
      platformDefault: 'en',
      isAuthenticated: true,
    });
    expect(mockSaveUserSettings).not.toHaveBeenCalled();
  });

  it('no-op when definitively anonymous (authLoading=false, isAuthenticated=false) — reconcileComplete=true, no mutation', async () => {
    window.localStorage.setItem('i18nextLng', 'nl');
    const { result } = await renderWithOpts({
      userId: undefined,
      accountLanguage: null,
      languageOfferAnswered: false,
      platformDefault: 'en',
      isAuthenticated: false,
      authLoading: false, // definitively anonymous
    });
    expect(mockSaveUserSettings).not.toHaveBeenCalled();
    // BUG-B fix: reconcileComplete must be true for definitively-anonymous visitors
    expect(result.current.reconcileComplete).toBe(true);
  });

  it('reconcileComplete stays false while auth is loading (guards against early banner before reconcile)', async () => {
    window.localStorage.setItem('i18nextLng', 'nl');
    const { result } = await renderWithOpts({
      userId: undefined,
      accountLanguage: null,
      languageOfferAnswered: false,
      platformDefault: 'en',
      isAuthenticated: false,
      authLoading: true, // auth still in-flight — not yet definitively anonymous
    });
    expect(mockSaveUserSettings).not.toHaveBeenCalled();
    expect(result.current.reconcileComplete).toBe(false);
  });
});
