import { useCallback, useState } from 'react';
import { useNativeUserSettingsWriter } from '@/domain/community/userCurrent/native/useNativeUserSettings';
import { withNotificationChoice, withSound } from './nativeNotificationPrefs';
import type { ChannelType, NotificationGroupId, SoundKey } from './notificationPayloadBuilders';
import { overrideKey, soundOverrideKey } from './userNotificationsMapper';

export type UseUserNotificationsTabDataParams = {
  userId: string | undefined;
};

export type UseUserNotificationsTabDataResult = {
  /** Map<key, boolean> applied on top of server values for instant UI feedback. */
  overrides: Map<string, boolean>;
  onToggle: (group: NotificationGroupId, property: string, type: ChannelType, next: boolean) => Promise<void>;
  /** Toggle a single sound preference; same optimistic-override + revert flow as `onToggle`. */
  onToggleSound: (key: SoundKey, next: boolean) => Promise<void>;
};

/**
 * Per-tab data hook for the User Notifications tab.
 *
 * Optimistic-overrides pattern (research §4 / Q5 / FR-064):
 * 1. `onToggle` writes the override into local state immediately → UI flips.
 * 2. Writes natively: a channel through setSettings(core/notification_prefs), a sound through
 *    setSettings(core/user_settings). Both replace the whole value, so each write merges the change into the
 *    user's current values, read just before (useNativeUserSettingsWriter: every other purpose's channels and
 *    every other setting are kept; upstream's updateUserSettings is not served).
 * 3. **On success**: the returned values update the cache (the tab's read), and the specific override is cleared.
 * 4. **On hard failure**: rolls back the override (UI snaps back to the
 *    server value) and rejects the returned promise; the tab reports it once,
 *    with the server's reason (the native client has no global error link).
 *
 * Push subscription state lives in `usePushNotificationContext` and is
 * wired separately by the integration page; this hook deals only with
 * the per-row channel toggles.
 */
export const useUserNotificationsTabData = ({
  userId,
}: UseUserNotificationsTabDataParams): UseUserNotificationsTabDataResult => {
  const [overrides, setOverrides] = useState<Map<string, boolean>>(() => new Map());
  const { updateNotificationPrefs, updateUserSettings } = useNativeUserSettingsWriter();

  const setOverride = useCallback((key: string, value: boolean) => {
    setOverrides(prev => {
      const next = new Map(prev);
      next.set(key, value);
      return next;
    });
  }, []);

  const clearOverride = useCallback((key: string) => {
    setOverrides(prev => {
      if (!prev.has(key)) return prev;
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  }, []);

  const onToggle = useCallback(
    async (group: NotificationGroupId, property: string, type: ChannelType, next: boolean) => {
      if (!userId) return;
      const key = overrideKey(group, property, type);
      // 1) Optimistic flip.
      setOverride(key, next);
      try {
        await updateNotificationPrefs(userId, current => withNotificationChoice(current, group, property, type, next));
        // 2) Success → drop the override (server now matches what the user wanted).
        clearOverride(key);
      } catch (err) {
        // 3) Hard failure → rollback and rethrow.
        clearOverride(key);
        throw err;
      }
    },
    [userId, updateNotificationPrefs, setOverride, clearOverride]
  );

  const onToggleSound = useCallback(
    async (key: SoundKey, next: boolean) => {
      if (!userId) return;
      const overrideK = soundOverrideKey(key);
      // 1) Optimistic flip.
      setOverride(overrideK, next);
      try {
        // Merged into the current settings: the sibling sound and every other key are kept.
        await updateUserSettings(userId, current => withSound(current, key, next));
        // 2) Success → drop the override.
        clearOverride(overrideK);
      } catch (err) {
        // 3) Hard failure → rollback and rethrow.
        clearOverride(overrideK);
        throw err;
      }
    },
    [userId, updateUserSettings, setOverride, clearOverride]
  );

  return { overrides, onToggle, onToggleSound };
};

export default useUserNotificationsTabData;
