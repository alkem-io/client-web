import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Sound = { chatMessage?: boolean };
const harness = vi.hoisted(() => ({
  userModel: undefined as { id: string; settings?: { notification?: { sound?: Sound } } } | undefined,
  updateUserSettings: vi.fn(),
}));

vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: harness.userModel }),
}));
// The native whole-value write of core/user_settings (merged into the current settings).
vi.mock('@/domain/community/userCurrent/native/useNativeUserSettings', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/community/userCurrent/native/useNativeUserSettings')>()),
  useNativeUserSettingsWriter: () => ({ updateUserSettings: harness.updateUserSettings }),
}));
// The legacy client is never used for the chat sound.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUpdateUserSettingsMutation: () => {
    throw new Error('Unserved mutation');
  },
}));

import { chatSoundStorageKey } from './chatSoundPreference';
import { useChatSound, useChatSoundEnabled } from './useChatSound';

const signIn = (id: string, chatMessage?: boolean) => {
  harness.userModel = { id, settings: { notification: { sound: { chatMessage } } } };
};

/** What the browser does in this tab when another tab of the same profile writes the key. */
const writeFromAnotherTab = (userId: string, value: string) => {
  localStorage.setItem(chatSoundStorageKey(userId), value);
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key: chatSoundStorageKey(userId), newValue: value }));
  });
};

describe('useChatSound', () => {
  beforeEach(() => {
    localStorage.clear();
    harness.userModel = undefined;
    harness.updateUserSettings.mockReset().mockResolvedValue(undefined);
  });

  it('is on by default and offers no way to change it to a visitor who is not signed in', () => {
    const { result } = renderHook(() => useChatSound());

    expect(result.current.enabled).toBe(true);
    expect(result.current.setEnabled).toBeUndefined();
  });

  it('copies the saved setting to storage on load, over a stale stored value', () => {
    localStorage.setItem(chatSoundStorageKey('load'), 'true');
    signIn('load', false);

    const { result } = renderHook(() => useChatSoundEnabled());

    expect(result.current).toBe(false);
    expect(localStorage.getItem(chatSoundStorageKey('load'))).toBe('false');
  });

  it('follows a change of the saved setting made elsewhere in this tab', () => {
    signIn('settings-page', true);
    const { result, rerender } = renderHook(() => useChatSoundEnabled());
    expect(result.current).toBe(true);

    signIn('settings-page', false);
    rerender();

    expect(result.current).toBe(false);
    expect(localStorage.getItem(chatSoundStorageKey('settings-page'))).toBe('false');
  });

  it('follows another tab, and a remount does not undo that with this tab’s older saved setting', () => {
    signIn('tabs', true);
    const first = renderHook(() => useChatSoundEnabled());

    writeFromAnotherTab('tabs', 'false');
    expect(first.result.current).toBe(false);

    first.unmount();
    const second = renderHook(() => useChatSoundEnabled());
    expect(second.result.current).toBe(false);
    expect(localStorage.getItem(chatSoundStorageKey('tabs'))).toBe('false');
  });

  it('ignores another user’s stored value', () => {
    localStorage.setItem(chatSoundStorageKey('someone-else'), 'false');
    signIn('own', undefined);

    const { result } = renderHook(() => useChatSoundEnabled());

    expect(result.current).toBe(true);
  });

  it('muting applies at once, is stored for the other tabs and saves the user setting', async () => {
    signIn('toggle', true);
    let save: (value: unknown) => void = () => {};
    harness.updateUserSettings.mockReturnValue(new Promise(resolve => (save = resolve)));
    const { result } = renderHook(() => useChatSound());

    let pending: Promise<void> | undefined;
    act(() => {
      pending = result.current.setEnabled?.(false);
    });

    // Before the save answers.
    expect(result.current.enabled).toBe(false);
    expect(localStorage.getItem(chatSoundStorageKey('toggle'))).toBe('false');
    expect(harness.updateUserSettings).toHaveBeenCalledOnce();
    const [userId, update] = harness.updateUserSettings.mock.calls[0];
    expect(userId).toBe('toggle');
    // Merged into the current settings: the in-app sound and every other key are carried.
    expect(
      update({
        language: 'nl',
        notification_sounds: { chat_message: true, in_app: false },
        dashboard: { activity_view: true },
      })
    ).toEqual({
      language: 'nl',
      notification_sounds: { chat_message: false, in_app: false },
      dashboard: { activity_view: true },
    });
    expect(update({})).toEqual({ notification_sounds: { chat_message: false } });

    await act(async () => {
      save(undefined);
      await pending;
    });
    expect(result.current.enabled).toBe(false);
  });

  it('a failed save restores the previous value and rejects', async () => {
    signIn('failure', true);
    harness.updateUserSettings.mockRejectedValue(new Error('network'));
    const { result } = renderHook(() => useChatSound());

    let failure: unknown;
    await act(async () => {
      await result.current.setEnabled?.(false).catch(error => {
        failure = error;
      });
    });

    expect(failure).toEqual(new Error('network'));
    expect(result.current.enabled).toBe(true);
    expect(localStorage.getItem(chatSoundStorageKey('failure'))).toBe('true');
  });

  it('ignores a press while a save is still running', async () => {
    signIn('double-press', true);
    let finishSave: () => void = () => {};
    harness.updateUserSettings.mockImplementation(
      () =>
        new Promise<void>(resolve => {
          finishSave = resolve;
        })
    );
    const { result } = renderHook(() => useChatSound());

    let first: Promise<void> | undefined;
    await act(async () => {
      first = result.current.setEnabled?.(false);
    });
    await act(async () => {
      await result.current.setEnabled?.(true);
    });

    expect(harness.updateUserSettings).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(chatSoundStorageKey('double-press'))).toBe('false');

    await act(async () => {
      finishSave();
      await first;
    });
    harness.updateUserSettings.mockResolvedValue({});
    await act(async () => {
      await result.current.setEnabled?.(true);
    });
    expect(harness.updateUserSettings).toHaveBeenCalledTimes(2);
  });

  it('still reads and saves the setting when storage is unavailable', async () => {
    signIn('private-mode', false);
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const { result } = renderHook(() => useChatSound());

    expect(result.current.enabled).toBe(false);
    await act(async () => {
      await result.current.setEnabled?.(true);
    });
    expect(harness.updateUserSettings).toHaveBeenCalledOnce();

    getItem.mockRestore();
    setItem.mockRestore();
  });
});
