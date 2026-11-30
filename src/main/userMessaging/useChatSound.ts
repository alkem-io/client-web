import { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  asSettingsValue,
  useNativeUserSettingsWriter,
} from '@/domain/community/userCurrent/native/useNativeUserSettings';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import {
  copySavedChatSoundToStorage,
  readStoredChatSound,
  subscribeToStoredChatSound,
  writeStoredChatSound,
} from './chatSoundPreference';

/**
 * Whether the chat sound is on for the current user, and the only place that
 * decides it: the value shared between tabs when there is one, else the saved
 * user setting, else on. Also keeps the shared value in step with the saved
 * setting as this tab loads it or sees it change (e.g. from the settings page).
 */
export const useChatSoundEnabled = () => {
  const { userModel } = useCurrentUserContext();
  const userId = userModel?.id;
  // The native current user's core/user_settings notification_sounds.chat_message.
  const savedEnabled = userModel?.settings?.notification?.sound?.chatMessage;
  const storedEnabled = useSyncExternalStore(subscribeToStoredChatSound, () =>
    userId ? readStoredChatSound(userId) : undefined
  );

  useEffect(() => {
    if (userId && savedEnabled !== undefined) {
      copySavedChatSoundToStorage(userId, savedEnabled);
    }
  }, [userId, savedEnabled]);

  return storedEnabled ?? savedEnabled ?? true;
};

/**
 * The chat sound state plus the way to change it from the chat itself.
 * `setEnabled` is undefined for a visitor who is not signed in.
 */
export const useChatSound = () => {
  const { userModel } = useCurrentUserContext();
  const userId = userModel?.id;
  const enabled = useChatSoundEnabled();
  // Native: core/user_settings through setSettings, merged into the current settings (it replaces the whole value).
  const { updateUserSettings } = useNativeUserSettingsWriter();
  const savingRef = useRef(false);

  /**
   * Applies the change in every tab at once, then saves it; a failed save is undone and rejects.
   * A press is ignored until the save has run: two saves have no guaranteed order, and an earlier
   * save's returned settings arriving after a later press would put the tabs back on the earlier choice.
   * The save's returned settings are the read-back: they update the native current user in the cache.
   */
  const setEnabled = async (next: boolean) => {
    if (!userId || savingRef.current) {
      return;
    }
    savingRef.current = true;
    writeStoredChatSound(userId, next);
    try {
      await updateUserSettings(userId, current => ({
        ...current,
        // The sibling in-app sound stays as it is.
        notification_sounds: { ...asSettingsValue(current.notification_sounds), chat_message: next },
      }));
    } catch (error) {
      // Leave a newer change alone, whether made here or in another tab.
      if (readStoredChatSound(userId) === next) {
        writeStoredChatSound(userId, enabled);
      }
      throw error;
    } finally {
      savingRef.current = false;
    }
  };

  return { enabled, setEnabled: userId ? setEnabled : undefined };
};
