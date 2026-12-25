import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  client: null as unknown,
  playSound: vi.fn(),
  setCallSoundMuted: vi.fn(),
  stopSound: vi.fn(),
  selectedRoomId: null as string | null,
  platformRoles: [] as string[],
  callsConfigured: true,
  alkemioRoomIdFor: vi.fn((matrixRoomId: string) =>
    new Map([
      ['!conv', 'alk-conv'],
      ['!second', 'alk-second'],
    ]).get(matrixRoomId)
  ),
  summaries: new Map<string, { muted: boolean; mutePending?: boolean }>(),
  summaryListeners: new Set<() => void>(),
}));

vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => harness.client }));
vi.mock('@/core/sound/soundPlayer', () => ({
  playSound: harness.playSound,
  setCallSoundMuted: harness.setCallSoundMuted,
  stopSound: harness.stopSound,
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({
    userModel: { id: 'me', settings: { notification: { sound: { chatMessage: true } } } },
    platformRoles: harness.platformRoles,
  }),
}));
vi.mock('../calls/callConfig', () => ({ isCallsConfigured: () => harness.callsConfigured }));
vi.mock('../UserMessagingContext', () => ({
  useUserMessagingContext: () => ({ selectedRoomId: harness.selectedRoomId }),
}));
vi.mock('./conversationSummaryStore', () => ({
  storeFor: () => ({
    alkemioRoomIdFor: harness.alkemioRoomIdFor,
    getSnapshot: () => harness.summaries,
    subscribe: (listener: () => void) => {
      harness.summaryListeners.add(listener);
      return () => harness.summaryListeners.delete(listener);
    },
  }),
}));

import { closeCall, getCallOverlay, openCall, setCallChatOpen } from '../calls/callOverlayStore';
import { setIncomingCallRooms } from '../calls/incomingCallStore';
import { chatSoundStorageKey } from '../chatSoundPreference';
import { useSyncChatSound } from './useSyncChatSound';

const makeClient = (initialSyncComplete: boolean) => {
  const handlers = new Map<string, (...args: unknown[]) => void>();
  return {
    getUserId: () => '@me:hs',
    isInitialSyncComplete: () => initialSyncComplete,
    on: (name: string, handler: (...args: unknown[]) => void) => handlers.set(name, handler),
    removeListener: vi.fn(),
    emit: (name: string, ...args: unknown[]) => handlers.get(name)?.(...args),
  };
};

const message = (sender = '@other:hs', content: { 'm.relates_to'?: { rel_type: string } } = {}) => ({
  getType: () => 'm.room.message',
  getSender: () => sender,
  isRelation: (relType: string) => content['m.relates_to']?.rel_type === relType,
});
const live = { liveEvent: true };

describe('useSyncChatSound', () => {
  beforeEach(() => {
    harness.playSound.mockReset().mockReturnValue(true);
    harness.setCallSoundMuted.mockClear();
    localStorage.clear();
    harness.selectedRoomId = null;
    harness.platformRoles = [];
    harness.callsConfigured = true;
    harness.summaries.clear();
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  });

  it('plays for a new message from someone else in one of the user’s conversations', () => {
    const client = makeClient(true);
    harness.client = client;
    renderHook(() => useSyncChatSound());

    client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, false, false, live);

    expect(harness.playSound).toHaveBeenCalledWith('chat');
  });

  it('an incoming edit plays no sound', () => {
    const client = makeClient(true);
    harness.client = client;
    renderHook(() => useSyncChatSound());

    const edit = message('@other:hs', { 'm.relates_to': { rel_type: 'm.replace' } });
    client.emit('Room.timeline', edit, { roomId: '!conv', tags: {} }, false, false, live);

    expect(harness.playSound).not.toHaveBeenCalled();
  });

  it('stays silent once the sound is muted from another tab, though this tab’s saved setting still says on', () => {
    const client = makeClient(true);
    harness.client = client;
    renderHook(() => useSyncChatSound());

    localStorage.setItem(chatSoundStorageKey('me'), 'false');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: chatSoundStorageKey('me'), newValue: 'false' }));
    });
    client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, false, false, live);
    expect(harness.playSound).not.toHaveBeenCalled();

    localStorage.setItem(chatSoundStorageKey('me'), 'true');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: chatSoundStorageKey('me'), newValue: 'true' }));
    });
    client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, false, false, live);
    expect(harness.playSound).toHaveBeenCalledOnce();
  });

  it('stays silent for own messages, the conversation being viewed, and rooms that are not conversations', () => {
    const client = makeClient(true);
    harness.client = client;
    harness.selectedRoomId = 'alk-conv';
    renderHook(() => useSyncChatSound());

    client.emit('Room.timeline', message('@me:hs'), { roomId: '!other', tags: {} }, false, false, live);
    client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, false, false, live);
    client.emit('Room.timeline', message(), { roomId: '!unlisted', tags: {} }, false, false, live);

    expect(harness.playSound).not.toHaveBeenCalled();
  });

  describe('while a call is open in this tab', () => {
    beforeEach(() => openCall({ conversationId: 'conversation-1', matrixRoomId: '!conv', intent: 'start_call' }));
    afterEach(() => closeCall(getCallOverlay()?.widgetId ?? ''));

    it('sounds for the conversation selected in the covered chat panel, until the call shows its chat', () => {
      const client = makeClient(true);
      harness.client = client;
      harness.selectedRoomId = 'alk-conv';
      renderHook(() => useSyncChatSound());

      client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, false, false, live);
      expect(harness.playSound).toHaveBeenCalledExactlyOnceWith('chat');

      act(() => setCallChatOpen(true));
      client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, false, false, live);
      expect(harness.playSound).toHaveBeenCalledOnce();
      client.emit('Room.timeline', message(), { roomId: '!second', tags: {} }, false, false, live);
      expect(harness.playSound).toHaveBeenCalledTimes(2);
    });

    it('does not ring for that same call, and rings for another', () => {
      const client = makeClient(true);
      harness.client = client;
      harness.selectedRoomId = 'alk-conv';
      harness.platformRoles = ['feature-beta-tester'];
      renderHook(() => useSyncChatSound());
      const callStarted = {
        getType: () => 'org.matrix.msc4075.rtc.notification',
        getSender: () => '@other:hs',
        isRelation: () => false,
      };

      client.emit('Room.timeline', callStarted, { roomId: '!conv', tags: {} }, false, false, live);
      expect(harness.playSound).not.toHaveBeenCalled();
      client.emit('Room.timeline', callStarted, { roomId: '!second', tags: {} }, false, false, live);
      expect(harness.playSound).toHaveBeenCalledExactlyOnceWith('call');
    });
  });

  it('never sounds for the initial sync backlog or back-paginated history', () => {
    const client = makeClient(false);
    harness.client = client;
    renderHook(() => useSyncChatSound());

    client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, false, false, live);
    expect(harness.playSound).not.toHaveBeenCalled();

    client.emit('sync', 'PREPARED');
    client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, true, false, live);
    client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, false, false, { liveEvent: false });
    expect(harness.playSound).not.toHaveBeenCalled();

    client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, false, false, live);
    expect(harness.playSound).toHaveBeenCalledOnce();
  });

  it('plays the call sound when someone else starts a call, 1:1 or group, for a beta tester where calls are configured', () => {
    const client = makeClient(true);
    harness.client = client;
    harness.platformRoles = ['feature-beta-tester'];
    renderHook(() => useSyncChatSound());
    const callStarted = (sender = '@other:hs') => ({
      getType: () => 'org.matrix.msc4075.rtc.notification',
      getSender: () => sender,
      isRelation: () => false,
    });

    client.emit('Room.timeline', callStarted('@me:hs'), { roomId: '!conv', tags: {} }, false, false, live);
    expect(harness.playSound).not.toHaveBeenCalled();

    client.emit('Room.timeline', callStarted(), { roomId: '!conv', tags: {} }, false, false, live);
    // Its own sound, not the message ping.
    expect(harness.playSound).toHaveBeenCalledExactlyOnceWith('call');
  });

  it('stays silent for a call starting for anyone the call controls are hidden from', () => {
    const client = makeClient(true);
    harness.client = client;
    const { rerender } = renderHook(() => useSyncChatSound());
    const callStarted = { getType: () => 'org.matrix.msc4075.rtc.notification', getSender: () => '@other:hs' };

    client.emit('Room.timeline', callStarted, { roomId: '!conv', tags: {} }, false, false, live);
    harness.platformRoles = ['feature-beta-tester'];
    harness.callsConfigured = false;
    rerender();
    client.emit('Room.timeline', callStarted, { roomId: '!conv', tags: {} }, false, false, live);

    expect(harness.playSound).not.toHaveBeenCalled();
  });

  it('uses the room tag for a new message before the first summary arrives', () => {
    const client = makeClient(true);
    harness.client = client;
    renderHook(() => useSyncChatSound());

    client.emit('Room.timeline', message(), { roomId: '!conv', tags: { 'io.alkemio.muted': {} } }, false, false, live);

    expect(harness.playSound).not.toHaveBeenCalled();
  });

  it('stays silent for a conversation the user just muted, before the tag syncs back', () => {
    const client = makeClient(true);
    harness.client = client;
    harness.summaries.set('alk-conv', { muted: true });
    renderHook(() => useSyncChatSound());

    client.emit('Room.timeline', message(), { roomId: '!conv', tags: {} }, false, false, live);

    expect(harness.playSound).not.toHaveBeenCalled();
  });

  it('plays for a conversation the user just unmuted, before the tag syncs back', () => {
    const client = makeClient(true);
    harness.client = client;
    harness.summaries.set('alk-conv', { muted: false });
    renderHook(() => useSyncChatSound());

    client.emit('Room.timeline', message(), { roomId: '!conv', tags: { 'io.alkemio.muted': {} } }, false, false, live);

    expect(harness.playSound).toHaveBeenCalledExactlyOnceWith('chat');
  });

  it('silences a call starting in a muted conversation', () => {
    const client = makeClient(true);
    harness.client = client;
    harness.platformRoles = ['feature-beta-tester'];
    harness.summaries.set('alk-conv', { muted: true });
    renderHook(() => useSyncChatSound());
    const callStarted = {
      getType: () => 'org.matrix.msc4075.rtc.notification',
      getSender: () => '@other:hs',
      isRelation: () => false,
    };

    client.emit('Room.timeline', callStarted, { roomId: '!conv', tags: {} }, false, false, live);

    expect(harness.playSound).not.toHaveBeenCalled();
  });

  it.each(['local toggle', 'synced tag'] as const)('stops the current ring when muted by %s', source => {
    const client = makeClient(true);
    const room = { roomId: '!conv', tags: {} as Record<string, object> };
    harness.client = client;
    harness.platformRoles = ['feature-beta-tester'];
    renderHook(() => useSyncChatSound());
    harness.stopSound.mockClear();
    const callStarted = {
      getType: () => 'org.matrix.msc4075.rtc.notification',
      getSender: () => '@other:hs',
      isRelation: () => false,
    };

    client.emit('Room.timeline', callStarted, room, false, false, live);
    expect(harness.playSound).toHaveBeenCalledExactlyOnceWith('call');
    harness.summaries.set('other-conversation', { muted: true });
    for (const listener of harness.summaryListeners) listener();
    expect(harness.stopSound).not.toHaveBeenCalled();

    if (source === 'local toggle') {
      harness.summaries.set('alk-conv', { muted: true });
      for (const listener of harness.summaryListeners) listener();
    } else {
      room.tags['io.alkemio.muted'] = {};
      client.emit('Room.tags', {}, room);
    }

    expect(harness.stopSound).toHaveBeenCalledExactlyOnceWith('call');
  });

  it('keeps the active ring tied to the audible call when another ring is debounced', () => {
    const client = makeClient(true);
    harness.client = client;
    harness.platformRoles = ['feature-beta-tester'];
    harness.playSound.mockReturnValueOnce(true).mockReturnValueOnce(false);
    renderHook(() => useSyncChatSound());
    harness.stopSound.mockClear();
    const callStarted = {
      getType: () => 'org.matrix.msc4075.rtc.notification',
      getSender: () => '@other:hs',
      isRelation: () => false,
    };

    client.emit('Room.timeline', callStarted, { roomId: '!conv', tags: {} }, false, false, live);
    client.emit('Room.timeline', callStarted, { roomId: '!second', tags: {} }, false, false, live);
    harness.summaries.set('alk-second', { muted: true });
    for (const listener of harness.summaryListeners) listener();
    expect(harness.stopSound).not.toHaveBeenCalled();

    harness.summaries.set('alk-conv', { muted: true });
    for (const listener of harness.summaryListeners) listener();
    expect(harness.stopSound).toHaveBeenCalledExactlyOnceWith('call');
  });

  it.each(['mute saved', 'mute failed', 'call ended'] as const)('handles a pending mute when the %s', outcome => {
    const client = makeClient(true);
    const room = { roomId: '!conv', tags: {} };
    harness.client = client;
    harness.platformRoles = ['feature-beta-tester'];
    renderHook(() => useSyncChatSound());
    harness.stopSound.mockClear();
    const callStarted = {
      getType: () => 'org.matrix.msc4075.rtc.notification',
      getSender: () => '@other:hs',
      isRelation: () => false,
    };
    client.emit('Room.timeline', callStarted, room, false, false, live);
    harness.summaries.set('alk-conv', { muted: true, mutePending: true });
    for (const listener of harness.summaryListeners) listener();
    expect(harness.setCallSoundMuted).toHaveBeenCalledExactlyOnceWith(true);
    expect(harness.stopSound).not.toHaveBeenCalled();

    if (outcome === 'call ended') {
      const decline = {
        getType: () => 'org.matrix.msc4310.rtc.decline',
        getSender: () => '@me:hs',
        getContent: () => ({}),
      };
      client.emit('Room.timeline', decline, room, false, false, live);
    }
    harness.summaries.set('alk-conv', { muted: outcome === 'mute saved' });
    for (const listener of harness.summaryListeners) listener();
    expect(harness.playSound).toHaveBeenCalledExactlyOnceWith('call');
    if (outcome === 'mute failed') {
      expect(harness.setCallSoundMuted.mock.calls).toEqual([[true], [false]]);
      expect(harness.stopSound).not.toHaveBeenCalled();
    } else {
      expect(harness.setCallSoundMuted).toHaveBeenCalledExactlyOnceWith(true);
      expect(harness.stopSound).toHaveBeenCalledExactlyOnceWith('call');
    }
  });

  it('cuts the call sound short when the call is answered here, and when no call is left to deal with', () => {
    harness.client = makeClient(true);
    act(() => setIncomingCallRooms(new Map([['alk-conv', { name: 'Maria', isGroup: false }]])));
    renderHook(() => useSyncChatSound());
    harness.stopSound.mockClear();

    // Answer: the call opens in this tab.
    act(() => openCall({ conversationId: 'conversation-1', matrixRoomId: '!conv', intent: 'join_existing_dm' }));
    expect(harness.stopSound).toHaveBeenCalledExactlyOnceWith('call');
    act(() => closeCall(getCallOverlay()?.widgetId ?? ''));
    harness.stopSound.mockClear();

    // Declined, answered elsewhere, or the caller gave up: nothing is waiting any more.
    act(() => setIncomingCallRooms(new Map()));
    expect(harness.stopSound).toHaveBeenCalledExactlyOnceWith('call');
  });

  it('cuts the call sound short when the call’s own events end the ring: caller leaves, joined elsewhere, declined', () => {
    const client = makeClient(true);
    harness.client = client;
    harness.platformRoles = ['feature-beta-tester'];
    renderHook(() => useSyncChatSound());
    const event = (type: string, sender: string, content: Record<string, unknown> = {}) => ({
      getType: () => type,
      getSender: () => sender,
      getContent: () => content,
      isRelation: () => false,
    });
    const ring = event('org.matrix.msc4075.rtc.notification', '@other:hs', { notification_type: 'ring' });
    const room = { roomId: '!conv', tags: {} };
    const member = 'org.matrix.msc3401.call.member';
    const endings = [
      event(member, '@other:hs'),
      event(member, '@me:hs', { application: 'm.call' }),
      event('org.matrix.msc4310.rtc.decline', '@me:hs'),
    ];

    for (const ending of endings) {
      client.emit('Room.timeline', ring, room, false, false, live);
      harness.stopSound.mockClear();
      // Another room, the caller still joining, or a message: the ring goes on.
      client.emit('Room.timeline', ending, { roomId: '!elsewhere', tags: {} }, false, false, live);
      client.emit('Room.timeline', event(member, '@other:hs', { application: 'm.call' }), room, false, false, live);
      expect(harness.stopSound).not.toHaveBeenCalled();

      client.emit('Room.timeline', ending, room, false, false, live);
      expect(harness.stopSound).toHaveBeenCalledExactlyOnceWith('call');
    }
  });
});
