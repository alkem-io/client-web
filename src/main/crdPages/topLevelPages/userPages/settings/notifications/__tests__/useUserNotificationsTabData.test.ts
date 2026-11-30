import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { overrideKey, soundOverrideKey } from '../userNotificationsMapper';

// ─── Native writer mock ───────────────────────────────────────────────────
// setSettings(core/notification_prefs) and setSettings(core/user_settings) replace the whole value, so each write is an
// update of the values just read (useNativeUserSettingsWriter); the test applies the update to a current snapshot.

const mockUpdateNotificationPrefs = vi.fn();
const mockUpdateUserSettings = vi.fn();
vi.mock('@/domain/community/userCurrent/native/useNativeUserSettings', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/community/userCurrent/native/useNativeUserSettings')>()),
  useNativeUserSettingsWriter: () => ({
    updateNotificationPrefs: mockUpdateNotificationPrefs,
    updateUserSettings: mockUpdateUserSettings,
  }),
}));
// The legacy client is never used for the notification settings.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUpdateUserSettingsMutation: () => {
    throw new Error('Unserved mutation');
  },
}));

import useUserNotificationsTabData from '../useUserNotificationsTabData';

// The user's effective channels per purpose (Actor.notificationPrefs), as the server reports them.
const currentPrefs = {
  space_communication_updates: { inapp: false, email: false, push: false },
  post_published: { inapp: true, email: false, push: false },
  comment_reply: { inapp: true, email: true, push: false },
};
const currentSettings = { language: 'nl', notification_sounds: { chat_message: true, in_app: true } };

beforeEach(() => {
  mockUpdateNotificationPrefs.mockReset().mockResolvedValue(undefined);
  mockUpdateUserSettings.mockReset().mockResolvedValue(undefined);
});

describe('useUserNotificationsTabData — optimistic flip', () => {
  it('writes the override immediately so the UI flips before the write resolves', () => {
    const { result } = renderHook(() => useUserNotificationsTabData({ userId: 'user-1' }));
    expect(result.current.overrides.size).toBe(0);

    let savePromise: Promise<void> = Promise.resolve();
    act(() => {
      savePromise = result.current.onToggle('space', 'communicationUpdates', 'inApp', true);
    });
    // Synchronously the override is set even though the write hasn't resolved.
    expect(result.current.overrides.get(overrideKey('space', 'communicationUpdates', 'inApp'))).toBe(true);
    return savePromise; // let the promise settle so the test cleans up
  });

  it('clears the specific override after a successful write', async () => {
    const { result } = renderHook(() => useUserNotificationsTabData({ userId: 'user-1' }));

    await act(async () => {
      await result.current.onToggle('space', 'communicationUpdates', 'inApp', true);
    });

    await waitFor(() => {
      expect(result.current.overrides.has(overrideKey('space', 'communicationUpdates', 'inApp'))).toBe(false);
    });
    expect(mockUpdateNotificationPrefs).toHaveBeenCalledTimes(1);
  });
});

describe('useUserNotificationsTabData — hard-failure revert (FR-064 / Q5)', () => {
  it('rolls back the override AND re-throws', async () => {
    mockUpdateNotificationPrefs.mockRejectedValueOnce(new Error('Network down'));
    const { result } = renderHook(() => useUserNotificationsTabData({ userId: 'user-1' }));

    let caughtError: unknown = null;
    await act(async () => {
      try {
        await result.current.onToggle('space', 'communicationUpdates', 'inApp', true);
      } catch (e) {
        caughtError = e;
      }
    });

    // Override removed → next render snaps back to the server value (false).
    expect(result.current.overrides.has(overrideKey('space', 'communicationUpdates', 'inApp'))).toBe(false);
    // Bubbled to the caller, which reports it once.
    expect(caughtError).toBeInstanceOf(Error);
    expect((caughtError as Error).message).toBe('Network down');
  });
});

describe('useUserNotificationsTabData — whole-value preservation', () => {
  it('writes core/notification_prefs with the row changed and every other purpose kept as it is', async () => {
    const { result } = renderHook(() => useUserNotificationsTabData({ userId: 'user-1' }));

    await act(async () => {
      await result.current.onToggle('space', 'communicationUpdates', 'inApp', true);
    });

    const [userId, update] = mockUpdateNotificationPrefs.mock.calls[0];
    expect(userId).toBe('user-1');
    expect(update(currentPrefs)).toEqual({
      // The toggled channel takes the new value; its other channels stay.
      space_communication_updates: { inapp: true, email: false, push: false },
      // Other purposes keep their current channels (post_published.inapp was on).
      post_published: { inapp: true, email: false, push: false },
      comment_reply: { inapp: true, email: true, push: false },
    });
    expect(mockUpdateUserSettings).not.toHaveBeenCalled();
  });
});

describe('useUserNotificationsTabData — guard clauses', () => {
  it('does not write when userId is undefined', async () => {
    const { result } = renderHook(() => useUserNotificationsTabData({ userId: undefined }));
    await act(async () => {
      await result.current.onToggle('space', 'communicationUpdates', 'inApp', true);
    });
    expect(mockUpdateNotificationPrefs).not.toHaveBeenCalled();
  });
});

describe('useUserNotificationsTabData — sound toggles (US3)', () => {
  it('flips optimistically, then clears the override after the write', async () => {
    const { result } = renderHook(() => useUserNotificationsTabData({ userId: 'user-1' }));

    let savePromise: Promise<void> = Promise.resolve();
    act(() => {
      savePromise = result.current.onToggleSound('chatMessage', false);
    });
    // Optimistic flip is synchronous.
    expect(result.current.overrides.get(soundOverrideKey('chatMessage'))).toBe(false);

    await act(async () => {
      await savePromise;
    });

    await waitFor(() => {
      expect(result.current.overrides.has(soundOverrideKey('chatMessage'))).toBe(false);
    });
    expect(mockUpdateUserSettings).toHaveBeenCalledTimes(1);
  });

  it('writes core/user_settings with the one sound changed, the sibling sound and other keys kept', async () => {
    const { result } = renderHook(() => useUserNotificationsTabData({ userId: 'user-1' }));

    await act(async () => {
      await result.current.onToggleSound('chatMessage', false);
    });

    const [userId, update] = mockUpdateUserSettings.mock.calls[0];
    expect(userId).toBe('user-1');
    expect(update(currentSettings)).toEqual({
      language: 'nl',
      notification_sounds: { chat_message: false, in_app: true },
    });
    expect(mockUpdateNotificationPrefs).not.toHaveBeenCalled();
  });

  it('rolls back AND re-throws on hard failure', async () => {
    mockUpdateUserSettings.mockRejectedValueOnce(new Error('Network down'));
    const { result } = renderHook(() => useUserNotificationsTabData({ userId: 'user-1' }));

    let caughtError: unknown = null;
    await act(async () => {
      try {
        await result.current.onToggleSound('inAppNotification', false);
      } catch (e) {
        caughtError = e;
      }
    });

    expect(result.current.overrides.has(soundOverrideKey('inAppNotification'))).toBe(false);
    expect((caughtError as Error).message).toBe('Network down');
  });

  it('does not write when userId is undefined', async () => {
    const { result } = renderHook(() => useUserNotificationsTabData({ userId: undefined }));
    await act(async () => {
      await result.current.onToggleSound('chatMessage', false);
    });
    expect(mockUpdateUserSettings).not.toHaveBeenCalled();
  });
});
