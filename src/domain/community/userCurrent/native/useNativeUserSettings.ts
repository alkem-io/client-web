import { useCallback, useMemo, useRef } from 'react';
import {
  useV2DashboardSaveUserSettingsMutation,
  useV2SaveNotificationPrefsMutation,
  useV2UserSettingsFaceLazyQuery,
  useV2UserSettingsFaceQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';

/** A setting value as the native server holds it: a JSON object. */
export type NativeSettingsValue = Record<string, unknown>;

export const asSettingsValue = (value: unknown): NativeSettingsValue | undefined =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as NativeSettingsValue) : undefined;

/** Thrown for a write over values that could not be read: the write is not sent. */
export const SETTINGS_NOT_READABLE = 'The user settings are not readable here, so they are not written over';

type SettingsFace = {
  /** core/user_settings; undefined while unread or when not readable. */
  settings: NativeSettingsValue | undefined;
  /** The effective notification channels per purpose; undefined while unread or when not readable. */
  notificationPrefs: NativeSettingsValue | undefined;
};

type FoundationActor = { id: string; settings?: unknown; notificationPrefs?: unknown } | null | undefined;

const ownFace = (actor: NonNullable<FoundationActor>): SettingsFace => ({
  // The viewer reads their own settings: none yet is an empty setting.
  settings: asSettingsValue(actor.settings) ?? {},
  notificationPrefs: asSettingsValue(actor.notificationPrefs),
});

const nodeFace = (node: unknown, userId: string): SettingsFace => {
  const user = asSettingsValue(node);
  if (!user || user.id !== userId) return { settings: undefined, notificationPrefs: undefined };
  return { settings: asSettingsValue(user.settings), notificationPrefs: asSettingsValue(user.notificationPrefs) };
};

/**
 * A user's native settings and notification preferences: the viewer's own from the foundation Viewer (no request),
 * another user's (an admin on their settings pages) through V2UserSettingsFace. A refused read is returned as its
 * error; an unreadable value is undefined, never a default.
 */
export const useNativeUserSettingsFace = (userId: string | undefined) => {
  const viewer = useNativeFoundation().data?.viewer.actor as FoundationActor;
  const own = Boolean(userId) && viewer?.id === userId;
  const { data, loading, error } = useV2UserSettingsFaceQuery({
    variables: { id: userId ?? '' },
    skip: !userId || own,
    fetchPolicy: 'cache-and-network',
  });
  if (own && viewer) return { ...ownFace(viewer), loading: false, error: undefined };
  return { ...nodeFace(data?.node, userId ?? ''), loading: Boolean(userId) && loading && !data, error };
};

/**
 * Native whole-value writes of a user's settings. The served setSettings replaces the whole setting, so each write
 * applies `update` to the values just read and sends the result, never a part alone: the viewer's own from the
 * foundation Viewer, another user's read first (network). The returned values update the cache, so the foundation
 * (the native current user) shows a write at once. A refused or unreadable read fails the write, which is not sent.
 * The returned functions are stable.
 */
export const useNativeUserSettingsWriter = () => {
  const foundation = useNativeFoundation();
  const [readFace] = useV2UserSettingsFaceLazyQuery({ fetchPolicy: 'network-only' });
  const [saveUserSettings] = useV2DashboardSaveUserSettingsMutation();
  const [saveNotificationPrefs] = useV2SaveNotificationPrefsMutation();
  const latest = useRef({ foundation, readFace, saveUserSettings, saveNotificationPrefs });
  latest.current = { foundation, readFace, saveUserSettings, saveNotificationPrefs };

  // The viewer's own values are at hand, so their write is sent at once (an unmount's write included).
  const readCurrent = useCallback((userId: string): SettingsFace | Promise<SettingsFace> => {
    const viewer = latest.current.foundation.data?.viewer.actor as FoundationActor;
    if (viewer?.id === userId) return ownFace(viewer);
    return latest.current.readFace({ variables: { id: userId } }).then(({ data, error }) => {
      // A refused read is the refusal the write reports.
      if (error) throw error;
      return nodeFace(data?.node, userId);
    });
  }, []);

  const updateUserSettings = useCallback(
    async (userId: string, update: (current: NativeSettingsValue) => NativeSettingsValue): Promise<void> => {
      const read = readCurrent(userId);
      const { settings } = read instanceof Promise ? await read : read;
      if (!settings) throw new Error(SETTINGS_NOT_READABLE);
      // The face's settings go back whole: the server splits the fact-backed settings it folds in (email_contact,
      // user_contact) back to their own facts, under their own privileges, in the same write (S24-SPACE-SETTINGS-FACT-MAPPING).
      await latest.current.saveUserSettings({ variables: { id: userId, value: update(settings) } });
    },
    [readCurrent]
  );

  const updateNotificationPrefs = useCallback(
    async (userId: string, update: (current: NativeSettingsValue) => NativeSettingsValue): Promise<void> => {
      // No preferences read is never an empty set: writing one purpose alone would drop every other choice.
      const read = readCurrent(userId);
      const { notificationPrefs } = read instanceof Promise ? await read : read;
      if (!notificationPrefs) throw new Error(SETTINGS_NOT_READABLE);
      await latest.current.saveNotificationPrefs({ variables: { id: userId, value: update(notificationPrefs) } });
    },
    [readCurrent]
  );

  return useMemo(
    () => ({ updateUserSettings, updateNotificationPrefs }),
    [updateUserSettings, updateNotificationPrefs]
  );
};
