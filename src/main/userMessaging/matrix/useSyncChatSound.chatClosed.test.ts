import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The chat panel is closed: no hook watches a conversation in the summary store, which is the real one here.
const harness = vi.hoisted(() => ({
  client: null as unknown,
  playSound: vi.fn(),
  platformRoles: [] as string[],
}));

vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => harness.client }));
vi.mock('@/core/sound/soundPlayer', () => ({
  playSound: harness.playSound,
  setCallSoundMuted: vi.fn(),
  stopSound: vi.fn(),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({
    userModel: { id: 'me', settings: { notification: { sound: { chatMessage: true } } } },
    platformRoles: harness.platformRoles,
  }),
}));
vi.mock('../calls/callConfig', () => ({ isCallsConfigured: () => true }));
vi.mock('../UserMessagingContext', () => ({ useUserMessagingContext: () => ({ selectedRoomId: null }) }));

import { storeFor } from './conversationSummaryStore';
import { useSyncChatSound } from './useSyncChatSound';

const HS = 'hs.test';
const conversationId = '019435a6-8be3-7d28-a5f2-b05f03f76455';

const makeClient = () => {
  const handlers = new Map<string, ((...args: unknown[]) => void)[]>();
  // The rooms the user's override push rules mute.
  const muted = new Set<string>();
  return {
    muted,
    pushRules: {
      global: {
        get override() {
          return [...muted].map(roomId => ({ rule_id: roomId, default: false, enabled: true, actions: [] }));
        },
      },
    },
    getUserId: () => `@me:${HS}`,
    isInitialSyncComplete: () => true,
    on: (name: string, handler: (...args: unknown[]) => void) => {
      handlers.set(name, [...(handlers.get(name) ?? []), handler]);
    },
    removeListener: vi.fn(),
    emit: (name: string, ...args: unknown[]) => {
      for (const handler of handlers.get(name) ?? []) handler(...args);
    },
  };
};

const makeRoom = ({
  membership = 'join',
  spaceParent = false,
}: {
  membership?: string;
  spaceParent?: boolean;
} = {}) => ({
  roomId: `!${conversationId}:${HS}`,
  getMyMembership: () => membership,
  currentState: {
    getStateEvents: (type: string) =>
      spaceParent && type === 'm.space.parent' ? [{ getContent: () => ({ via: [HS] }) }] : [],
  },
});

const event = (type: string) => ({
  getType: () => type,
  getSender: () => `@other:${HS}`,
  getContent: () => ({}),
  isRelation: () => false,
});
const message = event('m.room.message');
const callStarted = event('org.matrix.msc4075.rtc.notification');
const live = { liveEvent: true };

const mountWithChatClosed = () => {
  const client = makeClient();
  harness.client = client;
  renderHook(() => useSyncChatSound());
  // Nothing was ever watched: the store holds no summary.
  expect(storeFor(client as never).getSnapshot().size).toBe(0);
  return client;
};

describe('useSyncChatSound with the chat closed', () => {
  beforeEach(() => {
    harness.playSound.mockReset().mockReturnValue(true);
    harness.platformRoles = [];
    localStorage.clear();
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  });

  it('plays the chat sound for a live message in one of the user’s conversations', () => {
    const client = mountWithChatClosed();

    client.emit('Room.timeline', message, makeRoom(), false, false, live);

    expect(harness.playSound).toHaveBeenCalledExactlyOnceWith('chat');
  });

  it('rings for a call starting in one of the user’s conversations, for a user calls are shown to', () => {
    harness.platformRoles = ['feature-beta-tester'];
    const client = mountWithChatClosed();

    client.emit('Room.timeline', callStarted, makeRoom(), false, false, live);

    expect(harness.playSound).toHaveBeenCalledExactlyOnceWith('call');
  });

  it('stays silent for a message or a call in a Space’s own room', () => {
    harness.platformRoles = ['feature-beta-tester'];
    const client = mountWithChatClosed();

    client.emit('Room.timeline', message, makeRoom({ spaceParent: true }), false, false, live);
    client.emit('Room.timeline', callStarted, makeRoom({ spaceParent: true }), false, false, live);

    expect(harness.playSound).not.toHaveBeenCalled();
  });

  it('stays silent for a muted conversation', () => {
    harness.platformRoles = ['feature-beta-tester'];
    const client = mountWithChatClosed();

    const muted = makeRoom();
    client.muted.add(muted.roomId);
    client.emit('Room.timeline', message, muted, false, false, live);
    client.emit('Room.timeline', callStarted, muted, false, false, live);

    expect(harness.playSound).not.toHaveBeenCalled();
  });

  it('stays silent for a conversation the user has left', () => {
    const client = mountWithChatClosed();

    client.emit('Room.timeline', message, makeRoom({ membership: 'leave' }), false, false, live);

    expect(harness.playSound).not.toHaveBeenCalled();
  });
});
