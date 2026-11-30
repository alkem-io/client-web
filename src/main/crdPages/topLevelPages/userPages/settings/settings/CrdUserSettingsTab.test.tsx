import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

// ---- Mocks ----

const mockI18nInstance = {
  options: { supportedLngs: ['en', 'nl', 'de', 'fr', 'es', 'bg'] },
  language: 'en',
  t: (key: string) => key,
  changeLanguage: vi.fn(),
};

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: mockI18nInstance }),
}));

// The viewer; the route's user is user-1 (their own settings) unless a test opens another user's.
const viewer = vi.hoisted(() => ({ id: 'user-1' }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({
    userModel: { id: viewer.id, settings: { language: null, languageOfferAnswered: false } },
  }),
}));

// The language row's native write (core/user_settings through setSettings, merged: useNativeLanguageSettings).
const saveLanguageSettingsMock = vi.fn();
vi.mock('@/domain/language/useNativeLanguageSettings', () => ({
  useNativeLanguageSettings: () => saveLanguageSettingsMock,
}));

vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => ({ language: { default: 'en', eligible: ['nl', 'de'] } }),
}));

// The legacy client is never used: the tab reads and writes natively.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUpdateUserSettingsMutation: () => {
    throw new Error('Unserved mutation');
  },
  useUserSettingsQuery: () => {
    throw new Error('Unserved query');
  },
}));
// The messages toggle: the face's settings.user_contact (core/user_contact, the contact fact).
const face = vi.hoisted(() => ({
  value: { settings: undefined, notificationPrefs: undefined, loading: false, error: undefined } as {
    settings: Record<string, unknown> | undefined;
    notificationPrefs: Record<string, unknown> | undefined;
    loading: boolean;
    error: Error | undefined;
  },
}));
// The toggle writes inside the merged core/user_settings write, which the server splits to the contact fact.
const updateUserSettingsMock = vi.fn();
vi.mock('@/domain/community/userCurrent/native/useNativeUserSettings', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/community/userCurrent/native/useNativeUserSettings')>()),
  useNativeUserSettingsFace: () => face.value,
  useNativeUserSettingsWriter: () => ({ updateUserSettings: updateUserSettingsMock }),
}));

vi.mock('../../useUserPageRouteContext', () => ({ default: () => ({ userId: 'user-1' }) }));
// The native client has no global error link: the tab reports a failed write through the Apollo handler.
const handleErrorMock = vi.fn();
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleErrorMock }));

// Capture the onLanguageChange prop that CrdUserSettingsTab passes down so the
// tests can invoke the real container orchestration without fighting Radix Select
// portal limitations in jsdom.
let capturedOnLanguageChange: ((code: string) => void) | null = null;
const messages = vi.hoisted(() => ({
  allow: undefined as boolean | undefined,
  toggle: undefined as ((next: boolean) => Promise<void> | void) | undefined,
}));
vi.mock('@/crd/components/user/settings/UserSettingsTabView', () => ({
  UserSettingsTabView: (props: {
    onLanguageChange: (code: string) => void;
    currentLanguage: string;
    allowOtherUsersToSendMessages: boolean | undefined;
    onToggleAllowMessages: (next: boolean) => Promise<void> | void;
  }) => {
    capturedOnLanguageChange = props.onLanguageChange;
    messages.allow = props.allowOtherUsersToSendMessages;
    messages.toggle = props.onToggleAllowMessages;
    // Render a minimal stub that satisfies the combobox ARIA role requirements.
    // aria-expanded is required for role="combobox" (a11y/useAriaPropsForRole).
    return (
      <button type="button" role="combobox" aria-expanded={false} aria-label="user.settings.language.label">
        {props.currentLanguage}
      </button>
    );
  },
}));

// Re-import after mock setup.
import CrdUserSettingsTab from './CrdUserSettingsTab';

// The face's settings as the server folds them: core/user_settings plus the fact-backed user_contact and email_contact.
const settingsData = (allowMessages: boolean, allowEmail: boolean) => {
  face.value = {
    settings: { language: 'nl', user_contact: allowMessages ? 'any_registered' : 'nobody', email_contact: allowEmail },
    notificationPrefs: undefined,
    loading: false,
    error: undefined,
  };
};

// Email-contact toggle temporarily DISABLED client-side (chat-only): these
// tests are skipped while the toggle is not rendered. Re-enable them together
// with the toggle in CrdUserSettingsTab.tsx / UserSettingsTabView.tsx.
describe('CrdUserSettingsTab (US4 — email-contact toggle)', () => {
  afterEach(() => {
    vi.clearAllMocks();
    capturedOnLanguageChange = null;
  });

  test.skip('email-contact toggle defaults to off and persists via updateUserSettings', async () => {
    settingsData(true, false);

    render(<CrdUserSettingsTab />);

    const emailSwitch = screen.getByLabelText('user.settings.communication.allowEmailContactLabel');
    expect(emailSwitch.getAttribute('aria-checked')).toBe('false');
  });

  test.skip('reflects an enabled email-contact preference', () => {
    settingsData(true, true);
    render(<CrdUserSettingsTab />);
    const emailSwitch = screen.getByLabelText('user.settings.communication.allowEmailContactLabel');
    expect(emailSwitch.getAttribute('aria-checked')).toBe('true');
  });
});

// T011 — language row write path (FR-011 / FR-017)
// These tests exercise the real CrdUserSettingsTab container orchestration:
// the native write, i18n.changeLanguage, and the error-rollback of the optimistic languageOverride.
describe('CrdUserSettingsTab language row (T011)', () => {
  afterEach(() => {
    vi.clearAllMocks();
    capturedOnLanguageChange = null;
    viewer.id = 'user-1';
  });

  test('renders language select with current account value', () => {
    settingsData(true, false);

    render(<CrdUserSettingsTab />);

    // The Select trigger is labelled with the language label translation key.
    const trigger = screen.getByRole('combobox', { name: 'user.settings.language.label' });
    expect(trigger).toBeTruthy();
  });

  test('onLanguageChange stores the language natively (answering the offer) and applies it with i18n.changeLanguage', async () => {
    settingsData(true, false);
    saveLanguageSettingsMock.mockResolvedValue(undefined);

    render(<CrdUserSettingsTab />);

    // capturedOnLanguageChange is the real handler from CrdUserSettingsTab (not a vi.fn stub)
    expect(capturedOnLanguageChange).not.toBeNull();
    if (!capturedOnLanguageChange) throw new Error('onLanguageChange not captured');

    await act(async () => {
      capturedOnLanguageChange?.('nl');
    });

    // The native write, with the correct payload (FR-011 / US2-AS5); the legacy mutation is not used for it.
    // Its returned settings update the native current user, which is the cross-device sync (US2-AS5).
    expect(saveLanguageSettingsMock).toHaveBeenCalledExactlyOnceWith('user-1', {
      language: 'nl',
      language_offer_answered: true,
    });
    expect(updateUserSettingsMock).not.toHaveBeenCalled();

    // FR-011 "applies immediately": i18n.changeLanguage must have been called with 'nl'
    expect(mockI18nInstance.changeLanguage).toHaveBeenCalledWith('nl');
  });

  test('on rejected mutation the optimistic languageOverride is reverted and i18n.changeLanguage is NOT called', async () => {
    settingsData(true, false);
    const refusal = new Error('network error');
    saveLanguageSettingsMock.mockRejectedValue(refusal);
    handleErrorMock.mockClear();

    render(<CrdUserSettingsTab />);

    expect(capturedOnLanguageChange).not.toBeNull();
    if (!capturedOnLanguageChange) throw new Error('onLanguageChange not captured');

    await act(async () => {
      try {
        await capturedOnLanguageChange?.('nl');
      } catch {
        // The container catches internally; this catch is for safety
      }
    });

    // The write was attempted
    expect(saveLanguageSettingsMock).toHaveBeenCalledTimes(1);
    // One message for the failed write, the Apollo handler's (the server's reason)
    expect(handleErrorMock).toHaveBeenCalledExactlyOnceWith(refusal);

    // On error the container reverts — i18n.changeLanguage is NOT called
    // (the optimistic override is rolled back, not applied)
    expect(mockI18nInstance.changeLanguage).not.toHaveBeenCalled();

    // The stub renders currentLanguage as the button text; after rollback it should be
    // the account language (null → platform default 'en'), not 'nl'
    const trigger = screen.getByRole('combobox', { name: 'user.settings.language.label' });
    expect(trigger.textContent).toBe('en');
  });

  test("an admin on another user's settings stores that user's language without switching their own display", async () => {
    viewer.id = 'admin-1';
    settingsData(true, false);
    saveLanguageSettingsMock.mockResolvedValue(undefined);

    render(<CrdUserSettingsTab />);

    await act(async () => {
      capturedOnLanguageChange?.('de');
    });

    expect(saveLanguageSettingsMock).toHaveBeenCalledExactlyOnceWith('user-1', {
      language: 'de',
      language_offer_answered: true,
    });
    expect(mockI18nInstance.changeLanguage).not.toHaveBeenCalled();
  });
});

// The messages toggle (legacy allowOtherUsersToSendMessages): the chat contact, native core/user_contact.
describe('CrdUserSettingsTab messages toggle (core/user_contact)', () => {
  afterEach(() => {
    vi.clearAllMocks();
    messages.allow = undefined;
    messages.toggle = undefined;
    viewer.id = 'user-1';
  });

  test.each([
    ['any_registered', true],
    ['nobody', false],
  ])('shows the stored contact %s as %s', (contact, allow) => {
    face.value = {
      settings: { user_contact: contact },
      notificationPrefs: undefined,
      loading: false,
      error: undefined,
    };
    render(<CrdUserSettingsTab />);
    expect(messages.allow).toBe(allow);
  });

  test('an unread or unreadable contact is shown as unavailable, never as a default', () => {
    face.value = { settings: { language: 'nl' }, notificationPrefs: undefined, loading: false, error: undefined };
    render(<CrdUserSettingsTab />);
    expect(messages.allow).toBeUndefined();

    face.value = { settings: undefined, notificationPrefs: undefined, loading: false, error: new Error('forbidden') };
    render(<CrdUserSettingsTab />);
    expect(messages.allow).toBeUndefined();
  });

  test.each([
    [false, 'nobody'],
    [true, 'any_registered'],
  ])('switching to %s writes user_contact %s inside the merged settings of the page user', async (next, contact) => {
    settingsData(!next, false);
    updateUserSettingsMock.mockResolvedValue(undefined);
    render(<CrdUserSettingsTab />);

    await act(async () => {
      await messages.toggle?.(next);
    });

    expect(updateUserSettingsMock).toHaveBeenCalledOnce();
    const [userId, update] = updateUserSettingsMock.mock.calls[0];
    expect(userId).toBe('user-1');
    // The face's object back whole, with the toggled contact: the server splits it to its fact.
    const current = { language: 'nl', email_contact: false, user_contact: next ? 'nobody' : 'any_registered' };
    expect(update(current)).toEqual({ ...current, user_contact: contact });
    expect(handleErrorMock).not.toHaveBeenCalled();
  });

  test('a refused write reports once and the switch returns to the stored value', async () => {
    settingsData(true, false);
    const refusal = new Error('forbidden');
    updateUserSettingsMock.mockRejectedValue(refusal);
    render(<CrdUserSettingsTab />);

    await act(async () => {
      await messages.toggle?.(false);
    });

    expect(handleErrorMock).toHaveBeenCalledExactlyOnceWith(refusal);
    expect(messages.allow).toBe(true);
  });
});
