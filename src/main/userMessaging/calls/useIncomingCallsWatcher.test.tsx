import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActorType } from '@/core/apollo/generated/graphql-schema';
import type { LiveCall } from './useActiveCallRooms';

const harness = vi.hoisted(() => ({
  conversations: [] as unknown[],
  active: new Map<string, LiveCall>() as ReadonlyMap<string, LiveCall>,
  platformRoles: ['feature-beta-tester'] as string[],
  guidanceVcId: null as string | null,
  roomsEnabled: undefined as boolean | undefined,
  selectedRoomId: null as string | null,
  setRingRooms: vi.fn(),
  summaries: new Map<string, { ringing?: { eventId: string; media: 'voice' | 'video' }; ringAt?: number }>(),
}));

// The conversations are the chat session's joined native rooms: `!<room id>:<homeserver>`, with the
// members it knows. Matrix carries no actor kind: the session knows the user and the guidance assistant.
type Member = { id: string; name: string };
const nativeRoom = (id: string, members: Member[], name?: string) => ({
  roomId: `!${id}:hs`,
  name: name ?? '',
  getJoinedMembers: () => members.map(member => ({ userId: `@${member.id}:hs`, rawDisplayName: member.name })),
  currentState: { getStateEvents: () => (name ? { getContent: () => ({ name }) } : undefined) },
});
const me = { id: 'me', name: 'Me' };
const ana = { id: 'ana', name: 'Ana' };
const vc = { id: 'vc', name: 'Guide' };
const rooms = [
  { id: 'direct', room: nativeRoom('direct', [me, ana]) },
  { id: 'group', room: nativeRoom('group', [], 'Team') },
  { id: 'guidance', room: nativeRoom('guidance', [vc]) },
];
const direct = { getContent: () => ({ '@ana:hs': ['!direct:hs'] }) };
vi.mock('../useUnreadConversationsCount', () => ({
  useNativeConversationRooms: (enabled: boolean) => {
    harness.roomsEnabled = enabled;
    return enabled ? { client: {}, rooms, direct } : { client: {}, rooms: [], direct: undefined };
  },
}));
vi.mock('../matrix/matrixRooms', () => ({
  nativeEntityId: (matrixId: string) => matrixId.slice(1, matrixId.indexOf(':')),
}));
// The actor directory gives the kinds the session does not carry: Ana is a user.
vi.mock('../matrix/useActorProfiles', () => ({
  useActorProfiles: (ids: readonly string[]) =>
    new Map(ids.filter(id => id === 'ana').map(id => [id, { displayName: 'Ana', kind: ActorType.User }])),
}));
vi.mock('@/main/crdPages/unifiedChat/UnifiedChatProvider', () => ({
  useUnifiedChatContext: () => ({ guidanceVcId: harness.guidanceVcId }),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ platformRoles: harness.platformRoles, userModel: { id: 'me' } }),
}));
vi.mock('../UserMessagingContext', () => ({
  useUserMessagingContext: () => ({ isEnabled: true, selectedRoomId: harness.selectedRoomId }),
}));
vi.mock('./callConfig', () => ({ isCallsConfigured: () => true }));
vi.mock('@/core/matrix/activeClient', () => ({
  useMatrixClient: () => ({}),
  useMatrixSessionEstablishing: () => false,
}));
vi.mock('../matrix/conversationSummaryStore', () => ({
  storeFor: () => ({ setRingRooms: harness.setRingRooms }),
  useConversationSummaries: () => harness.summaries,
}));
vi.mock('./useActiveCallRooms', () => ({
  useLiveCalls: (conversations: unknown[]) => {
    harness.conversations = conversations;
    return harness.active;
  },
}));

const othersCall: LiveCall = {
  matrixRoomId: '!r:hs',
  startedTs: 1,
  latestTs: 1,
  withMe: false,
  withMyDevice: false,
  participants: ['ann'],
};
const running = (...roomIds: string[]) => new Map(roomIds.map(roomId => [roomId, othersCall]));

import { getIncomingCallRooms } from './incomingCallStore';
import { useIncomingCallsWatcher } from './useIncomingCallsWatcher';

describe('useIncomingCallsWatcher', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    harness.platformRoles = ['feature-beta-tester'];
    harness.guidanceVcId = 'vc';
    harness.active = new Map();
    harness.selectedRoomId = null;
    harness.summaries = new Map();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('loads the conversations after the startup delay, then watches them for calls the user is not in and publishes those', () => {
    harness.active = running('group');
    renderHook(() => useIncomingCallsWatcher());
    expect(harness.roomsEnabled).toBe(false);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(harness.roomsEnabled).toBe(true);
    expect(harness.conversations).toEqual([
      {
        roomId: 'direct',
        isGroup: false,
        isGuidance: false,
        members: [
          { id: 'me', type: ActorType.User, displayName: 'Me' },
          { id: 'ana', type: ActorType.User, displayName: 'Ana' },
        ],
        name: 'Ana',
      },
      { roomId: 'group', isGroup: true, isGuidance: false, members: [], name: 'Team' },
      {
        roomId: 'guidance',
        isGroup: true,
        isGuidance: true,
        members: [{ id: 'vc', type: ActorType.VirtualContributor, displayName: 'Guide' }],
        name: undefined,
      },
    ]);
    expect([...getIncomingCallRooms()]).toEqual([['group', { name: 'Team', isGroup: true }]]);
  });

  it('names a direct call after the other person', () => {
    harness.active = running('direct', 'group');
    renderHook(() => useIncomingCallsWatcher());
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect([...getIncomingCallRooms()]).toEqual([
      ['direct', { name: 'Ana', isGroup: false }],
      ['group', { name: 'Team', isGroup: true }],
    ]);
  });

  it('loads and watches nothing for someone who is not a beta tester', () => {
    harness.platformRoles = [];
    renderHook(() => useIncomingCallsWatcher());
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(harness.roomsEnabled).toBe(false);
    expect(harness.conversations).toEqual([]);
    expect(harness.setRingRooms).toHaveBeenLastCalledWith(new Set(), new Set());
  });

  it('makes a ring an entry in the 1:1 conversations with another person only; a group gets its calls instead', () => {
    renderHook(() => useIncomingCallsWatcher());
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(harness.setRingRooms).toHaveBeenLastCalledWith(new Set(['direct']), new Set(['group']));
  });

  // From here on: a call dealt with stays dealt with for the rest of the file.
  it('leaves out a call the user is in on any device', () => {
    harness.active = new Map([
      [
        'direct',
        {
          matrixRoomId: '!direct:hs',
          startedTs: 1,
          latestTs: 2,
          withMe: true,
          withMyDevice: false,
          participants: ['ann', 'me'],
        },
      ],
      ['group', othersCall],
    ]);
    renderHook(() => useIncomingCallsWatcher());
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect([...getIncomingCallRooms()]).toEqual([['group', { name: 'Team', isGroup: true }]]);
  });

  it('keeps a 1:1 call while its conversation is open and its ring rings, but counts an open group call as seen', () => {
    // Later than the direct call dealt with above, so a new call.
    harness.active = new Map([
      [
        'direct',
        {
          matrixRoomId: '!direct:hs',
          startedTs: 10,
          latestTs: 10,
          withMe: false,
          withMyDevice: false,
          participants: ['ann'],
        },
      ],
      ['group', othersCall],
    ]);
    harness.selectedRoomId = 'direct';
    harness.summaries = new Map([['direct', { ringing: { eventId: '$ring', media: 'video' as const } }]]);
    const { rerender } = renderHook(() => useIncomingCallsWatcher());
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect([...getIncomingCallRooms()]).toEqual([
      ['direct', { name: 'Ana', isGroup: false }],
      ['group', { name: 'Team', isGroup: true }],
    ]);

    harness.selectedRoomId = 'group';
    rerender();
    expect([...getIncomingCallRooms()]).toEqual([['direct', { name: 'Ana', isGroup: false }]]);
  });

  it('counts an open 1:1 call as seen once its ring has stopped, and not before that ring is known', () => {
    // Later than the calls dealt with above, so a new call.
    const newCall = { ...othersCall, startedTs: 1_000_000, latestTs: 1_000_000 };
    harness.active = new Map([['direct', newCall]]);
    harness.selectedRoomId = 'direct';
    const { rerender } = renderHook(() => useIncomingCallsWatcher());
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect([...getIncomingCallRooms()]).toEqual([['direct', { name: 'Ana', isGroup: false }]]);

    // The summary is known but holds no ring yet, or only an earlier call's: this call's ring has not arrived.
    harness.summaries = new Map([['direct', {}]]);
    rerender();
    expect([...getIncomingCallRooms()]).toEqual([['direct', { name: 'Ana', isGroup: false }]]);
    harness.summaries = new Map([['direct', { ringAt: 999_999 }]]);
    rerender();
    expect([...getIncomingCallRooms()]).toEqual([['direct', { name: 'Ana', isGroup: false }]]);

    // Its ring is ringing.
    harness.summaries = new Map([
      ['direct', { ringing: { eventId: '$ring', media: 'video' as const }, ringAt: 1_000_050 }],
    ]);
    rerender();
    expect([...getIncomingCallRooms()]).toEqual([['direct', { name: 'Ana', isGroup: false }]]);

    // Its ring has stopped.
    harness.summaries = new Map([['direct', { ringAt: 1_000_050 }]]);
    rerender();
    expect([...getIncomingCallRooms()]).toEqual([]);
  });
});
