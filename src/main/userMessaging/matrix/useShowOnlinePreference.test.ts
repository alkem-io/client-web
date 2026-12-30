import { act, renderHook, waitFor } from '@testing-library/react';
import { ClientEvent, SyncState } from 'matrix-js-sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({ client: null as unknown }));

vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => harness.client }));

import { useMatrixPresence, useOwnStatusMessage } from './useMatrixPresence';
import { useShowOnlinePreference } from './useShowOnlinePreference';

const EVENT_TYPE = 'io.alkemio.chat.presence';

type FakeEvent = { getType: () => string; getContent: () => Record<string, unknown> };
const accountDataEvent = (type: string, content: Record<string, unknown>): FakeEvent => ({
  getType: () => type,
  getContent: () => content,
});

const makeClient = (accountData: Record<string, Record<string, unknown>> = {}, firstSyncDone = true) => {
  // biome-ignore lint/suspicious/noExplicitAny: handlers take an account data event or a sync state
  const handlers = new Map<string, Set<(payload: any) => void>>();
  const emit = (name: string, payload: FakeEvent | SyncState) => {
    for (const handler of [...(handlers.get(name) ?? [])]) {
      handler(payload);
    }
  };
  const client = {
    // What sync has delivered, and what the homeserver has stored.
    accountData,
    stored: { ...accountData },
    isInitialSyncComplete: () => firstSyncDone,
    getUserId: () => '@me:hs',
    getUser: () => ({ presence: 'online', events: { presence: { getContent: () => ({ status_msg: 'Lunch' }) } } }),
    getAccountData: (type: string) => (type in accountData ? accountDataEvent(type, accountData[type]) : undefined),
    // The request alone: resolves when the homeserver has stored the value, which sync delivers later.
    setAccountDataRaw: vi.fn(async (type: string, content: Record<string, unknown>) => {
      client.stored[type] = content;
      return {};
    }),
    // As the SDK does: sends nothing when sync already delivered this value, and otherwise resolves
    // only once sync has echoed a change back.
    setAccountData: vi.fn(async (type: string, content: Record<string, unknown>) => {
      if (JSON.stringify(accountData[type]) === JSON.stringify(content)) {
        return {};
      }
      const echoed = new Promise<void>(resolve => client.on(ClientEvent.AccountData, () => resolve()));
      await client.setAccountDataRaw(type, content);
      await echoed;
      return {};
    }),
    setSyncPresence: vi.fn(async () => {}),
    setPresence: vi.fn((_update: unknown) => Promise.resolve()),
    // biome-ignore lint/suspicious/noExplicitAny: as above
    on: vi.fn((name: string, handler: (payload: any) => void) => {
      handlers.set(name, (handlers.get(name) ?? new Set()).add(handler));
    }),
    // biome-ignore lint/suspicious/noExplicitAny: as above
    removeListener: vi.fn((name: string, handler: (payload: any) => void) => {
      handlers.get(name)?.delete(handler);
    }),
    emit,
    listening: (name: string) => (handlers.get(name)?.size ?? 0) > 0,
    // One sync response. As the homeserver does, it carries the setting only when it differs from what
    // sync delivered before. `content` stands for what was stored when a waiting request was answered.
    sync: (content = client.stored[EVENT_TYPE]) => {
      if (JSON.stringify(content) !== JSON.stringify(accountData[EVENT_TYPE])) {
        accountData[EVENT_TYPE] = content;
        emit(ClientEvent.AccountData, accountDataEvent(EVENT_TYPE, content));
      }
      emit(ClientEvent.Sync, SyncState.Syncing);
    },
  };
  return client;
};

/** A request the test settles itself. */
const heldRequest = () => {
  let resolve: () => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<Record<string, unknown>>((res, rej) => {
    resolve = () => res({});
    reject = rej;
  });
  return { promise, resolve, reject };
};

const ON = { show_online: true };
const OFF = { show_online: false };

describe('useShowOnlinePreference', () => {
  beforeEach(() => {
    harness.client = null;
  });

  it('applies the setting at mount when the first sync is already done, absent meaning off', () => {
    const on = makeClient({ [EVENT_TYPE]: { show_online: true } });
    harness.client = on;
    renderHook(() => useShowOnlinePreference());
    expect(on.setSyncPresence).toHaveBeenCalledExactlyOnceWith('online');

    const none = makeClient();
    harness.client = none;
    renderHook(() => useShowOnlinePreference());
    expect(none.setSyncPresence).toHaveBeenCalledExactlyOnceWith('offline');
  });

  it('leaves the offline start alone until the first sync is done, then goes online when the setting is on', () => {
    const client = makeClient({ [EVENT_TYPE]: { show_online: true } }, false);
    harness.client = client;
    renderHook(() => useShowOnlinePreference());
    expect(client.setSyncPresence).not.toHaveBeenCalled();

    act(() => client.emit(ClientEvent.Sync, SyncState.Prepared));

    expect(client.setSyncPresence).toHaveBeenCalledExactlyOnceWith('online');
  });

  it('stays offline after the first sync when nothing is stored', () => {
    const client = makeClient({}, false);
    harness.client = client;
    const { result } = renderHook(() => useShowOnlinePreference());

    act(() => client.emit(ClientEvent.Sync, SyncState.Prepared));

    expect(result.current.showOnline).toBe(false);
    expect(client.setSyncPresence).toHaveBeenCalledExactlyOnceWith('offline');
  });

  it('stays offline after the first sync when the setting arrived as off', () => {
    const client = makeClient({}, false);
    harness.client = client;
    const { result } = renderHook(() => useShowOnlinePreference());

    act(() => {
      client.accountData[EVENT_TYPE] = { show_online: false };
      client.emit(ClientEvent.AccountData, accountDataEvent(EVENT_TYPE, { show_online: false }));
      client.emit(ClientEvent.Sync, SyncState.Prepared);
    });

    expect(result.current.showOnline).toBe(false);
    expect(client.setSyncPresence).not.toHaveBeenCalledWith('online');
  });

  it('is off while the account data is absent, says nothing or says off, and on only when it says so', () => {
    harness.client = makeClient();
    expect(renderHook(() => useShowOnlinePreference()).result.current.showOnline).toBe(false);

    harness.client = makeClient({ [EVENT_TYPE]: {} });
    expect(renderHook(() => useShowOnlinePreference()).result.current.showOnline).toBe(false);

    harness.client = makeClient({ [EVENT_TYPE]: { show_online: false } });
    expect(renderHook(() => useShowOnlinePreference()).result.current.showOnline).toBe(false);

    harness.client = makeClient({ [EVENT_TYPE]: { show_online: true } });
    expect(renderHook(() => useShowOnlinePreference()).result.current.showOnline).toBe(true);
  });

  it('is off without a Matrix client', () => {
    expect(renderHook(() => useShowOnlinePreference()).result.current.showOnline).toBe(false);
  });

  it('follows a change made on another device into the sync loop, without sending presence', () => {
    const client = makeClient();
    harness.client = client;
    const { result } = renderHook(() => useShowOnlinePreference());

    act(() => {
      client.accountData[EVENT_TYPE] = { show_online: false };
      client.emit(ClientEvent.AccountData, accountDataEvent(EVENT_TYPE, { show_online: false }));
    });
    expect(result.current.showOnline).toBe(false);
    expect(client.setSyncPresence).toHaveBeenLastCalledWith('offline');

    act(() => {
      client.accountData[EVENT_TYPE] = { show_online: true };
      client.emit(ClientEvent.AccountData, accountDataEvent(EVENT_TYPE, { show_online: true }));
    });
    expect(result.current.showOnline).toBe(true);
    expect(client.setSyncPresence).toHaveBeenLastCalledWith('online');

    expect(client.setPresence).not.toHaveBeenCalled();
  });

  it('ignores other account data', () => {
    const client = makeClient();
    harness.client = client;
    renderHook(() => useShowOnlinePreference());
    client.setSyncPresence.mockClear();

    act(() => {
      client.emit(ClientEvent.AccountData, accountDataEvent('m.direct', {}));
    });

    expect(client.setSyncPresence).not.toHaveBeenCalled();
  });

  it('switching off saves it, syncs offline, and then clears presence and status message once', async () => {
    const client = makeClient();
    harness.client = client;
    const { result } = renderHook(() => useShowOnlinePreference());

    await act(() => result.current.setShowOnline(false));

    expect(client.setAccountDataRaw).toHaveBeenCalledWith(EVENT_TYPE, { show_online: false });
    expect(client.setSyncPresence).toHaveBeenCalledWith('offline');
    expect(client.setPresence).toHaveBeenCalledExactlyOnceWith({ presence: 'offline', status_msg: '' });
    expect(client.setSyncPresence.mock.invocationCallOrder[0]).toBeLessThan(
      client.setPresence.mock.invocationCallOrder[0]
    );
    expect(result.current.showOnline).toBe(false);
  });

  it('switching off waits as a rate-limiting homeserver asks and retries once', async () => {
    const client = makeClient();
    client.setPresence.mockRejectedValueOnce({ errcode: 'M_LIMIT_EXCEEDED', data: { retry_after_ms: 20 } });
    harness.client = client;
    const { result } = renderHook(() => useShowOnlinePreference());

    await act(() => result.current.setShowOnline(false));

    expect(client.setPresence).toHaveBeenCalledTimes(2);
    expect(client.setPresence).toHaveBeenLastCalledWith({ presence: 'offline', status_msg: '' });
  });

  it('does not retry the offline presence once the setting is back on', async () => {
    const client = makeClient();
    let refuse: (error: unknown) => void = () => {};
    client.setPresence.mockImplementationOnce(
      () =>
        new Promise<void>((_, reject) => {
          refuse = reject;
        })
    );
    harness.client = client;
    const { result } = renderHook(() => useShowOnlinePreference());

    let switchingOff: Promise<void> = Promise.resolve();
    act(() => {
      switchingOff = result.current.setShowOnline(false);
    });
    await waitFor(() => expect(client.setPresence).toHaveBeenCalledOnce());
    refuse({ errcode: 'M_LIMIT_EXCEEDED', data: { retry_after_ms: 30 } });
    // Lets the refusal start the wait, so only the check after the wait can stop the retry.
    await new Promise(resolve => setTimeout(resolve, 0));
    await act(() => result.current.setShowOnline(true));
    await act(() => switchingOff);

    expect(client.setPresence).toHaveBeenCalledOnce();
    expect(client.setSyncPresence).toHaveBeenLastCalledWith('online');
  });

  it('switching off rejects and stays off when the presence clear fails', async () => {
    const client = makeClient();
    client.setPresence.mockRejectedValueOnce(new Error('network down'));
    harness.client = client;
    const { result } = renderHook(() => useShowOnlinePreference());

    await act(() => expect(result.current.setShowOnline(false)).rejects.toThrow('network down'));

    expect(client.setAccountDataRaw).toHaveBeenCalledExactlyOnceWith(EVENT_TYPE, { show_online: false });
    expect(result.current.showOnline).toBe(false);
    expect(client.setSyncPresence).toHaveBeenLastCalledWith('offline');
  });

  it('a session that starts with the setting off or absent clears presence and status message, once', async () => {
    const client = makeClient({}, false);
    harness.client = client;
    renderHook(() => useShowOnlinePreference());
    expect(client.setPresence).not.toHaveBeenCalled();

    await act(async () => {
      client.emit(ClientEvent.Sync, SyncState.Prepared);
      client.emit(ClientEvent.Sync, SyncState.Prepared);
    });

    expect(client.setPresence).toHaveBeenCalledExactlyOnceWith({ presence: 'offline', status_msg: '' });
  });

  it('a session that starts with the setting on sends no presence', async () => {
    const client = makeClient({ [EVENT_TYPE]: { show_online: true } }, false);
    harness.client = client;
    renderHook(() => useShowOnlinePreference());

    await act(async () => {
      client.emit(ClientEvent.Sync, SyncState.Prepared);
    });

    expect(client.setPresence).not.toHaveBeenCalled();
  });

  it('sends no presence clear when the user is already back on by the time the save returns', async () => {
    const client = makeClient({ [EVENT_TYPE]: ON });
    const switchOff = heldRequest();
    client.setAccountDataRaw.mockReturnValueOnce(switchOff.promise);
    harness.client = client;
    const { result } = renderHook(() => useShowOnlinePreference());

    await act(async () => {
      const switchingOff = result.current.setShowOnline(false);
      const switchingOn = result.current.setShowOnline(true);
      switchOff.resolve();
      await Promise.all([switchingOff, switchingOn]);
    });

    expect(client.setPresence).not.toHaveBeenCalled();
  });

  it('switching on saves it and syncs online, without sending presence', async () => {
    const client = makeClient({ [EVENT_TYPE]: { show_online: false } });
    harness.client = client;
    const { result } = renderHook(() => useShowOnlinePreference());

    await act(() => result.current.setShowOnline(true));

    expect(client.setAccountDataRaw).toHaveBeenCalledWith(EVENT_TYPE, { show_online: true });
    expect(client.setSyncPresence).toHaveBeenLastCalledWith('online');
    expect(client.setPresence).not.toHaveBeenCalled();
  });

  it('rejects without changing anything when the homeserver refuses, and without a client', async () => {
    const client = makeClient({ [EVENT_TYPE]: { show_online: true } });
    client.setAccountDataRaw.mockRejectedValueOnce(new Error('M_FORBIDDEN'));
    harness.client = client;
    const { result, rerender } = renderHook(() => useShowOnlinePreference());

    await expect(result.current.setShowOnline(false)).rejects.toThrow('M_FORBIDDEN');
    expect(client.setSyncPresence).not.toHaveBeenCalledWith('offline');
    expect(client.setPresence).not.toHaveBeenCalled();

    harness.client = null;
    rerender();
    await expect(result.current.setShowOnline(false)).rejects.toThrow();
  });

  it('removes its account data listener on unmount', () => {
    const client = makeClient();
    harness.client = client;
    const { unmount } = renderHook(() => useShowOnlinePreference());
    expect(client.listening(ClientEvent.AccountData)).toBe(true);

    unmount();

    expect(client.listening(ClientEvent.AccountData)).toBe(false);
  });
});

describe('useShowOnlinePreference before sync delivers the change', () => {
  // Everything that reads the setting: the chat panel, the always-mounted subscriber, and presence.
  const renderReaders = () => {
    const panel = renderHook(() => useShowOnlinePreference());
    const subscriber = renderHook(() => useShowOnlinePreference());
    const presence = renderHook(() => useMatrixPresence(['ann']));
    const status = renderHook(() => useOwnStatusMessage());
    return {
      setShowOnline: (value: boolean) => panel.result.current.setShowOnline(value),
      setStatusMessage: (text: string) => status.result.current.setStatusMessage(text),
      statusMessage: () => status.result.current.statusMessage,
      shown: () => [
        panel.result.current.showOnline,
        subscriber.result.current.showOnline,
        presence.result.current.get('ann')?.presence === 'online',
      ],
    };
  };
  const allOn = [true, true, true];
  const allOff = [false, false, false];

  it('every reader shows the choice at once, and keeps it while an older sync response comes in', async () => {
    const client = makeClient({ [EVENT_TYPE]: OFF });
    const save = heldRequest();
    client.setAccountDataRaw.mockReturnValueOnce(save.promise);
    harness.client = client;
    const readers = renderReaders();

    let saving: Promise<void> = Promise.resolve();
    act(() => {
      saving = readers.setShowOnline(true);
    });
    expect(readers.shown()).toEqual(allOn);

    client.stored[EVENT_TYPE] = ON;
    save.resolve();
    await act(() => saving);
    expect(client.setSyncPresence).toHaveBeenLastCalledWith('online');
    act(() => client.sync(OFF));
    expect(readers.shown()).toEqual(allOn);

    act(() => client.sync());
    expect(readers.shown()).toEqual(allOn);
  });

  it('a status message saved right after switching on is sent', async () => {
    const client = makeClient({ [EVENT_TYPE]: OFF });
    harness.client = client;
    const readers = renderReaders();

    await act(async () => {
      void readers.setShowOnline(true);
      await readers.setStatusMessage('Lunch');
    });

    expect(client.setPresence).toHaveBeenCalledExactlyOnceWith({ presence: 'online', status_msg: 'Lunch' });
  });

  it('a status message saved while switching on is in flight is shown at once and sent once that is accepted', async () => {
    const client = makeClient({ [EVENT_TYPE]: OFF });
    const save = heldRequest();
    client.setAccountDataRaw.mockReturnValueOnce(save.promise);
    harness.client = client;
    const readers = renderReaders();

    let saves: Promise<void>[] = [];
    await act(async () => {
      saves = [readers.setShowOnline(true), readers.setStatusMessage('In a workshop')];
    });
    expect(readers.shown()).toEqual(allOn);
    expect(readers.statusMessage()).toBe('In a workshop');
    expect(client.setPresence).not.toHaveBeenCalled();

    save.resolve();
    await act(() => Promise.all(saves));

    expect(client.setPresence).toHaveBeenCalledExactlyOnceWith({ presence: 'online', status_msg: 'In a workshop' });
    expect(readers.statusMessage()).toBe('In a workshop');
  });

  it('a status message saved while switching on is in flight is never sent, and no longer shown, once that is refused', async () => {
    const client = makeClient({ [EVENT_TYPE]: OFF });
    const save = heldRequest();
    client.setAccountDataRaw.mockReturnValueOnce(save.promise);
    harness.client = client;
    const readers = renderReaders();

    let switching: Promise<void> = Promise.resolve();
    let savingStatus: Promise<void> = Promise.resolve();
    await act(async () => {
      switching = readers.setShowOnline(true);
      savingStatus = readers.setStatusMessage('In a workshop');
    });
    expect(readers.statusMessage()).toBe('In a workshop');

    save.reject(new Error('M_FORBIDDEN'));
    // Only the switch reports the failure; the status message is dropped with it.
    await act(async () => {
      await expect(switching).rejects.toThrow('M_FORBIDDEN');
      await expect(savingStatus).resolves.toBeUndefined();
    });

    expect(client.setPresence).not.toHaveBeenCalled();
    expect(readers.shown()).toEqual(allOff);
    expect(readers.statusMessage()).toBe('Lunch');
  });

  it('a clear held up by the rate limit is still sent when switching back on is refused meanwhile', async () => {
    const client = makeClient({ [EVENT_TYPE]: ON });
    let refuseClear: (error: unknown) => void = () => {};
    client.setPresence.mockImplementationOnce(
      () =>
        new Promise<void>((_, reject) => {
          refuseClear = reject;
        })
    );
    harness.client = client;
    const readers = renderReaders();

    let switchingOff: Promise<void> = Promise.resolve();
    act(() => {
      switchingOff = readers.setShowOnline(false);
    });
    await waitFor(() => expect(client.setPresence).toHaveBeenCalledOnce());
    const switchOn = heldRequest();
    client.setAccountDataRaw.mockReturnValueOnce(switchOn.promise);
    let switchingOn: Promise<void> = Promise.resolve();
    act(() => {
      switchingOn = readers.setShowOnline(true);
    });
    refuseClear({ errcode: 'M_LIMIT_EXCEEDED', data: { retry_after_ms: 20 } });
    // Past the wait, so the retry is due while the setting is still being saved.
    await act(() => new Promise(resolve => setTimeout(resolve, 60)));
    expect(client.setPresence).toHaveBeenCalledOnce();

    switchOn.reject(new Error('M_FORBIDDEN'));
    await act(async () => {
      await expect(switchingOn).rejects.toThrow('M_FORBIDDEN');
      await switchingOff;
    });

    expect(client.setPresence).toHaveBeenCalledTimes(2);
    expect(client.setPresence).toHaveBeenLastCalledWith({ presence: 'offline', status_msg: '' });
  });

  it('a refused change moves every reader back and rejects', async () => {
    const client = makeClient({ [EVENT_TYPE]: OFF });
    const save = heldRequest();
    client.setAccountDataRaw.mockReturnValueOnce(save.promise);
    harness.client = client;
    const readers = renderReaders();

    let saving: Promise<void> = Promise.resolve();
    act(() => {
      saving = readers.setShowOnline(true);
    });
    expect(readers.shown()).toEqual(allOn);

    save.reject(new Error('M_FORBIDDEN'));
    await act(() => expect(saving).rejects.toThrow('M_FORBIDDEN'));
    expect(readers.shown()).toEqual(allOff);
    expect(client.setSyncPresence).not.toHaveBeenCalledWith('online');
  });

  it('a refused change moves back to the last saved choice when sync has not delivered that one yet', async () => {
    const client = makeClient({ [EVENT_TYPE]: ON });
    harness.client = client;
    const readers = renderReaders();
    await act(() => readers.setShowOnline(false));

    client.setAccountDataRaw.mockRejectedValueOnce(new Error('network down'));
    await act(() => expect(readers.setShowOnline(true)).rejects.toThrow('network down'));

    expect(readers.shown()).toEqual(allOff);
    expect(client.setSyncPresence).toHaveBeenLastCalledWith('offline');
  });

  it('rapid clicks: the last one wins on screen and on the homeserver, whatever happens to the first', async () => {
    for (const settleFirst of ['resolve', 'reject'] as const) {
      const client = makeClient({ [EVENT_TYPE]: ON });
      const first = heldRequest();
      client.setAccountDataRaw.mockReturnValueOnce(first.promise);
      harness.client = client;
      const readers = renderReaders();

      const saves: Promise<void>[] = [];
      for (const value of [false, true, false, true]) {
        await act(async () => {
          saves.push(readers.setShowOnline(value));
        });
        expect(readers.shown()).toEqual(value ? allOn : allOff);
      }
      // Nothing overtakes the request in flight.
      expect(client.setAccountDataRaw).toHaveBeenCalledExactlyOnceWith(EVENT_TYPE, OFF);

      act(() => client.sync(OFF));
      expect(readers.shown()).toEqual(allOn);

      first[settleFirst](new Error('network down'));
      await act(() => Promise.all(saves));

      // The clicks in between were overtaken before their turn, so only the last is sent.
      expect(client.setAccountDataRaw).toHaveBeenCalledTimes(2);
      expect(client.stored[EVENT_TYPE]).toEqual(ON);
      expect(client.setPresence).not.toHaveBeenCalled();
      expect(readers.shown()).toEqual(allOn);

      act(() => client.sync());
      act(() => client.sync());
      expect(readers.shown()).toEqual(allOn);
    }
  });

  it('switching off syncs offline and sends the clear without waiting for sync', async () => {
    const client = makeClient({ [EVENT_TYPE]: ON });
    harness.client = client;
    const readers = renderReaders();

    await act(() => readers.setShowOnline(false));

    expect(client.accountData[EVENT_TYPE]).toEqual(ON);
    expect(client.setPresence).toHaveBeenCalledExactlyOnceWith({ presence: 'offline', status_msg: '' });
    expect(client.setSyncPresence).toHaveBeenLastCalledWith('offline');
    expect(client.setSyncPresence.mock.invocationCallOrder.at(-1)).toBeLessThan(
      client.setPresence.mock.invocationCallOrder[0]
    );
  });

  it('switching off and on again leaves no status message, since the clear removed it', async () => {
    const client = makeClient({ [EVENT_TYPE]: ON });
    harness.client = client;
    const readers = renderReaders();
    expect(readers.statusMessage()).toBe('Lunch');

    await act(() => readers.setShowOnline(false));
    await act(() => readers.setShowOnline(true));

    expect(client.setPresence).toHaveBeenCalledExactlyOnceWith({ presence: 'offline', status_msg: '' });
    expect(readers.statusMessage()).toBe('');
  });

  it('another device overriding the choice before sync delivered it wins, even when sync shows no change', async () => {
    const client = makeClient({ [EVENT_TYPE]: OFF });
    harness.client = client;
    const readers = renderReaders();
    await act(() => readers.setShowOnline(true));
    // Back to what sync delivered last, so no response will carry the setting.
    client.stored[EVENT_TYPE] = OFF;

    act(() => client.sync());
    act(() => client.sync());

    expect(readers.shown()).toEqual(allOff);
    expect(client.setSyncPresence).toHaveBeenLastCalledWith('offline');
  });

  it('a change from another device still comes through after the choice was delivered', async () => {
    const client = makeClient({ [EVENT_TYPE]: OFF });
    harness.client = client;
    const readers = renderReaders();
    await act(() => readers.setShowOnline(true));
    act(() => client.sync());

    client.stored[EVENT_TYPE] = OFF;
    act(() => client.sync());

    expect(readers.shown()).toEqual(allOff);
    expect(client.setSyncPresence).toHaveBeenLastCalledWith('offline');
  });
});
