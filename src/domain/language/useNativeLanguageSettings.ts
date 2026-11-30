import { useCallback } from 'react';
import { useNativeUserSettingsWriter } from '@/domain/community/userCurrent/native/useNativeUserSettings';

/** The language keys of the user's `core/user_settings` (NativeCurrentUserProvider reads the same keys). */
export type NativeLanguageSettingsPatch = { language?: string; language_offer_answered?: true };

/**
 * Writes a language choice natively. Upstream wrote it through `updateUserSettings`, which the native server does not
 * serve, so the answer was never kept and the offer came back on every page load.
 * The patch is merged into the user's current core/user_settings (useNativeUserSettingsWriter: setSettings replaces
 * the whole setting), and the returned settings update the native current user at once. The function is stable.
 */
export const useNativeLanguageSettings = () => {
  const { updateUserSettings } = useNativeUserSettingsWriter();
  return useCallback(
    (userId: string, patch: NativeLanguageSettingsPatch) =>
      updateUserSettings(userId, current => ({ ...current, ...patch })),
    [updateUserSettings]
  );
};
