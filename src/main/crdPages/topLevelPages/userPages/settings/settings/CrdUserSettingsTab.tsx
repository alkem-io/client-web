import type { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
// Do not import the i18n singleton directly — it runs side-effects on import
// that break tests. Use i18nInstance from useTranslation() instead.
// supportedLngs is pulled from i18nInstance.options.supportedLngs at runtime.
import { UserSettingsTabView } from '@/crd/components/user/settings/UserSettingsTabView';
import {
  useNativeUserSettingsFace,
  useNativeUserSettingsWriter,
} from '@/domain/community/userCurrent/native/useNativeUserSettings';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { useNativeLanguageSettings } from '@/domain/language/useNativeLanguageSettings';
import { useConfig } from '@/domain/platform/config/useConfig';
import useUserPageRouteContext from '../../useUserPageRouteContext';

/** The chat contact modes of core/user_contact: legacy allowOtherUsersToSendMessages true / false (A2.2). */
const ALLOW_MESSAGES = 'any_registered';
const NO_MESSAGES = 'nobody';

const CrdUserSettingsTab = () => {
  const handleError = useApolloErrorHandler();
  const { userId } = useUserPageRouteContext();

  const { language: languageConfig } = useConfig();
  const platformDefault = languageConfig?.default ?? 'en';

  // The messages toggle is the user's chat contact: the native face folds core/user_contact into settings
  // (settings.user_contact, the contact fact), the viewer's own from the foundation, another user's read for an admin.
  // An unread or unreadable value is undefined and the row shows as unavailable, never as a default.
  const face = useNativeUserSettingsFace(userId);
  const contact = face.settings?.user_contact;
  const savedAllowMessages = contact === ALLOW_MESSAGES ? true : contact === NO_MESSAGES ? false : undefined;
  // Written inside the merged core/user_settings write: the server splits user_contact to its own setting and fact
  // (write UPDATE, as legacy updateUserSettings) in the same transaction; the returned settings update the cache, so the
  // switch shows the stored value. Upstream's updateUserSettings is not served.
  const { updateUserSettings } = useNativeUserSettingsWriter();
  const [messagesOverride, setMessagesOverride] = useState<boolean | null>(null);
  // Email-contact toggle temporarily disabled client-side (chat-only).
  // const [emailContactOverride, setEmailContactOverride] = useState<boolean | null>(null);
  const [communicationSaving, setCommunicationSaving] = useState(false);

  const allowMessages = messagesOverride ?? savedAllowMessages;

  const onToggleAllowMessages = async (next: boolean) => {
    if (!userId) return;
    setMessagesOverride(next);
    setCommunicationSaving(true);
    try {
      await updateUserSettings(userId, current => ({ ...current, user_contact: next ? ALLOW_MESSAGES : NO_MESSAGES }));
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
    } finally {
      setMessagesOverride(null);
      setCommunicationSaving(false);
    }
  };

  // ── Language (T011 — FR-011/FR-017) ──────────────────────────────────
  // Current effective language: account setting (the native current user's core/user_settings language)
  // ?? platform default.
  const { userModel } = useCurrentUserContext();
  const accountLanguage = userModel?.settings?.language ?? null;
  // Written natively (core/user_settings through setSettings), merged into the user's current settings.
  const saveLanguageSettings = useNativeLanguageSettings();
  const [languageSaving, setLanguageSaving] = useState(false);
  const [languageOverride, setLanguageOverride] = useState<string | null>(null);
  const currentLanguage = languageOverride ?? accountLanguage ?? platformDefault;

  // Full supported set (not just eligible — FR-017).
  // Pull supportedLngs from the i18next instance options to avoid importing the
  // config singleton (which has side-effects that break unit tests).
  const { i18n: i18nInstance } = useTranslation();
  const supportedLngsRaw: string[] = Array.isArray(i18nInstance.options.supportedLngs)
    ? (i18nInstance.options.supportedLngs as string[])
    : [];
  const availableLanguages = supportedLngsRaw
    .filter(lng => lng !== 'cimode')
    // biome-ignore lint/suspicious/noExplicitAny: dynamic key — lng is a supported language code
    .map(lng => ({ code: lng, label: String((i18nInstance as any).t(`languages.${lng}`)) }));

  const onLanguageChange = async (languageCode: string) => {
    if (!userId) return;
    setLanguageOverride(languageCode);
    setLanguageSaving(true);
    try {
      // The native settings document latches nothing itself: choosing a language answers the offer (FR-023).
      await saveLanguageSettings(userId, { language: languageCode, language_offer_answered: true });
      // Apply immediately (FR-011), to the viewer's own display only: an admin setting another user's language
      // keeps their own. Use the i18n instance from useTranslation()
      // to avoid importing the config singleton (side-effects in tests).
      if (userId === userModel?.id) void i18nInstance.changeLanguage(languageCode);
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
      // Revert the optimistic override on error.
      setLanguageOverride(null);
    } finally {
      setLanguageSaving(false);
    }
  };

  return (
    <UserSettingsTabView
      loading={face.loading}
      allowOtherUsersToSendMessages={allowMessages}
      communicationSaving={communicationSaving}
      onToggleAllowMessages={onToggleAllowMessages}
      currentLanguage={currentLanguage}
      availableLanguages={availableLanguages}
      languageSaving={languageSaving}
      onLanguageChange={onLanguageChange}
    />
  );
};

export default CrdUserSettingsTab;
