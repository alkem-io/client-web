import { EventEmitter } from 'node:events';
import { act, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Drives the real watcher, call stores, tab badge and header count together, with only the
// Matrix client, GraphQL and the context around them faked. Each "tab" gets fresh module
// instances, as a browser tab would, and shares only the window and its localStorage.

const harness = vi.hoisted(() => ({ client: null as unknown, isDirect: false }));

// The conversation is the chat session's joined native room `!room:hs` with Ana: a group named Team, or a 1:1 when the
// user's m.direct names it. Opening a group conversation counts as seeing its call; a 1:1 call rings until answered or
// declined. The actor directory says Ana is a user, so a 1:1 with her is callable.
const nativeRoom = {
  roomId: '!room:hs',
  get name() {
    return harness.isDirect ? 'Ana' : 'Team';
  },
  getMyMembership: () => 'join',
  on: () => {},
  off: () => {},
  getJoinedMembers: () => [
    { userId: '@me:hs', rawDisplayName: 'Me' },
    { userId: '@ana:hs', rawDisplayName: 'Ana' },
  ],
  currentState: {
    getStateEvents: () => (harness.isDirect ? undefined : { getContent: () => ({ name: 'Team' }) }),
  },
};
const directAccountData = { getContent: () => ({ '@ana:hs': ['!room:hs'] }) };

vi.mock('@/core/matrix/activeClient', () => ({
  useMatrixClient: () => harness.client,
  useMatrixSessionEstablishing: () => false,
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ platformRoles: ['feature-beta-tester'], userModel: { id: 'me' } }),
}));
vi.mock('@/main/crdPages/unifiedChat/UnifiedChatProvider', () => ({
  useUnifiedChatContext: () => ({ guidanceVcId: null }),
}));
vi.mock('@/main/userMessaging/calls/callConfig', () => ({ isCallsConfigured: () => true }));
vi.mock('@/main/userMessaging/matrix/useActorProfiles', async () => {
  const { ActorType } = await import('@/core/apollo/generated/graphql-schema');
  return {
    useActorProfiles: (ids: readonly string[]) =>
      new Map(ids.filter(id => id === 'ana').map(id => [id, { displayName: 'Ana', kind: ActorType.User }])),
  };
});
vi.mock('@/main/userMessaging/matrix/matrixRooms', () => ({
  CLIENT_ROOM: 'Room',
  CLIENT_SYNC: 'sync',
  ROOM_UNREAD_NOTIFICATIONS: 'Room.UnreadNotifications',
  notificationCount: () => 0,
  resolveMatrixRoomId: async (_client: unknown, alkemioRoomId: string) => `!${alkemioRoomId}:hs`,
  // The header count lists the joined native rooms: `!<alkemio room id>:<homeserver>`.
  nativeEntityId: (matrixId: string) => matrixId.slice(1, matrixId.indexOf(':')),
  joinedConversationId: (room: { roomId: string; getMyMembership: () => string }) =>
    room.getMyMembership() === 'join' ? room.roomId.slice(1, room.roomId.indexOf(':')) : undefined,
}));
vi.mock('@/main/userMessaging/matrix/conversationSummaryStore', () => ({
  useConversationSummaries: () => null,
  displayedUnreadCount: () => 0,
  storeFor: () => ({ setRingRooms: () => {} }),
}));
vi.mock('@/main/inAppNotifications/useUnreadNotificationsCount', () => ({ useUnreadNotificationsCount: () => 0 }));
vi.mock('@/main/tabBadge/faviconBadge', () => ({ setFaviconBadge: vi.fn(), clearFaviconBadge: vi.fn() }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, values?: { name?: string }) => `${key}:${values?.name}` }),
}));
// Each tab has its own title; the real tabs do not share a document. Registered per tab in
// openTab, since a hoisted mock's factory is not run again after resetModules.
const tabDocumentTitle = () => {
  let prefix = '';
  let override: string | null = null;
  return {
    setBaseTitle: () => {},
    setTitlePrefix: (next: string) => {
      prefix = next;
    },
    setTitleOverride: (next: string | null) => {
      override = next;
    },
    tabTitle: () => `${prefix}${override ?? 'Alkemio'}`,
  };
};
// The conversation open in a tab comes from that tab's own provider.
vi.mock('@/main/userMessaging/UserMessagingContext', async () => {
  const { createContext, useContext } = await import('react');
  const TabContext = createContext<string | null>(null);
  return {
    TabContext,
    useUserMessagingContext: () => ({ isEnabled: true, isOpen: false, selectedRoomId: useContext(TabContext) }),
  };
});

type FakeMembership = {
  sender: string;
  deviceId: string;
  createdTs(): number;
  isExpired(): boolean;
  getMsUntilExpiry(): number;
};

const membership = (sender: string, createdTs: number): FakeMembership => ({
  sender,
  deviceId: 'D',
  createdTs: () => createdTs,
  isExpired: () => false,
  getMsUntilExpiry: () => 3_600_000,
});

class FakeSession extends EventEmitter {
  memberships: FakeMembership[] = [];
}

const session = new FakeSession();
const makeClient = () =>
  Object.assign(new EventEmitter(), {
    matrixRTC: Object.assign(new EventEmitter(), { getRoomSession: () => session }),
    getRoom: (roomId: string) => ({ roomId }),
    getUserId: () => '@me:hs',
    getDeviceId: () => 'MINE',
    getSyncState: () => 'SYNCING',
    getRooms: () => [nativeRoom],
    getAccountData: (type: string) => (harness.isDirect && type === 'm.direct' ? directAccountData : undefined),
  });

const setMemberships = (memberships: FakeMembership[]) =>
  act(() => {
    session.memberships = memberships;
    session.emit('memberships_changed');
  });

const callTitle = () => (harness.isDirect ? 'call.callingYou:Ana' : 'call.groupCall:Team');

/** Mounts one tab: its own module instances, with the conversation open in it under its control. */
const openTab = async () => {
  vi.resetModules();
  const documentTitle = tabDocumentTitle();
  vi.doMock('@/core/routing/documentTitle', () => documentTitle);
  const { useIncomingCallsWatcher } = await import('./useIncomingCallsWatcher');
  const { useUnreadTabBadge } = await import('@/main/tabBadge/useUnreadTabBadge');
  const { useUnreadConversationsCount } = await import('@/main/userMessaging/useUnreadConversationsCount');
  const { getIncomingCallRooms } = await import('./incomingCallStore');
  const { dismissCall } = await import('./callDismissalStore');
  const { tabTitle } = documentTitle;
  const { TabContext } = (await import('@/main/userMessaging/UserMessagingContext')) as unknown as {
    TabContext: React.Context<string | null>;
  };
  let selectedRoomId: string | null = null;
  const view = renderHook(
    () => {
      useIncomingCallsWatcher();
      useUnreadTabBadge();
      return useUnreadConversationsCount();
    },
    {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(TabContext, { value: selectedRoomId }, children),
    }
  );
  await act(async () => {
    vi.advanceTimersByTime(2000);
  });
  await act(async () => {});
  return {
    /** Whether this tab's title, header count and store all show the call. */
    alerting: () => {
      // The title alternates, so it is checked over one full switch.
      act(() => {});
      let inTitle = tabTitle().includes(callTitle());
      act(() => {
        vi.advanceTimersByTime(1500);
      });
      inTitle ||= tabTitle().includes(callTitle());
      const inStore = getIncomingCallRooms().has('room');
      const inCount = view.result.current > 0;
      expect(new Set([inTitle, inStore, inCount]).size, 'title, store and header count disagree').toBe(1);
      return inStore;
    },
    select: (roomId: string | null) =>
      act(() => {
        selectedRoomId = roomId;
        view.rerender();
      }),
    /** What the ringing banner's Decline does. */
    decline: (latestTs: number) => act(() => dismissCall('room', latestTs)),
    unmount: view.unmount,
  };
};

let documentActive = true;
const setDocumentActive = (active: boolean) =>
  act(() => {
    documentActive = active;
    window.dispatchEvent(new Event(active ? 'focus' : 'blur'));
  });

describe('the incoming-call alert', () => {
  // Each tab re-imports its modules after resetModules. The first import also transforms the
  // whole graph, which under a full parallel run outlasts a test's 5 s budget; done once here,
  // each tab only evaluates modules that are already transformed.
  beforeAll(async () => {
    await import('./useIncomingCallsWatcher');
    await import('@/main/tabBadge/useUnreadTabBadge');
    await import('@/main/userMessaging/useUnreadConversationsCount');
    await import('./incomingCallStore');
  }, 60_000);

  let tabs: Awaited<ReturnType<typeof openTab>>[] = [];
  const tab = async () => {
    const opened = await openTab();
    tabs.push(opened);
    return opened;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    harness.isDirect = false;
    harness.client = makeClient();
    session.memberships = [membership('@ana:hs', 1_000)];
    documentActive = true;
    vi.spyOn(document, 'hasFocus').mockImplementation(() => documentActive);
  });
  afterEach(() => {
    for (const opened of tabs) {
      opened.unmount();
    }
    tabs = [];
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('alerts for a call the user has not dealt with', async () => {
    const tabA = await tab();
    expect(tabA.alerting()).toBe(true);
  });

  it('stops in every tab once the conversation is opened in one of them, and stays stopped after it is closed', async () => {
    const tabB = await tab();
    const tabA = await tab();
    expect(tabB.alerting()).toBe(true);

    tabA.select('room');
    expect(tabA.alerting()).toBe(false);
    // Another tab hears of the change through the storage event, which the browser fires there.
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: window.localStorage.key(0) }));
    });
    expect(tabB.alerting()).toBe(false);

    tabA.select(null);
    expect(tabA.alerting()).toBe(false);
  });

  it('does not count a conversation left open in a background tab as seen', async () => {
    const tabB = await tab();
    const tabA = await tab();
    setDocumentActive(false);
    tabA.select('room');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: null }));
    });
    expect(tabA.alerting()).toBe(false);
    expect(tabB.alerting()).toBe(true);

    setDocumentActive(true);
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: null }));
    });
    expect(tabB.alerting()).toBe(false);
  });

  it('keeps ringing a 1:1 call while its conversation is open, until it is declined in one tab', async () => {
    harness.isDirect = true;
    const tabB = await tab();
    const tabA = await tab();
    tabA.select('room');
    expect(tabA.alerting()).toBe(true);
    expect(tabB.alerting()).toBe(true);

    tabA.decline(1_000);
    expect(tabA.alerting()).toBe(false);
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: window.localStorage.key(0) }));
    });
    expect(tabB.alerting()).toBe(false);
  });

  it('does not alert again after the user joins and then leaves, while others stay in', async () => {
    const tabA = await tab();
    setMemberships([membership('@ana:hs', 1_000), membership('@me:hs', 2_000)]);
    expect(tabA.alerting()).toBe(false);

    setMemberships([membership('@ana:hs', 1_000)]);
    expect(tabA.alerting()).toBe(false);
  });

  it('still knows the call once everyone who was in it back then has left', async () => {
    const tabA = await tab();
    tabA.select('room');
    tabA.select(null);
    setMemberships([membership('@ana:hs', 1_000), membership('@bo:hs', 3_000)]);
    setMemberships([membership('@bo:hs', 3_000)]);
    expect(tabA.alerting()).toBe(false);
  });

  it('alerts again for a new call in the same conversation', async () => {
    const tabA = await tab();
    tabA.select('room');
    tabA.select(null);
    setMemberships([]);
    expect(tabA.alerting()).toBe(false);

    setMemberships([membership('@ana:hs', 9_000)]);
    expect(tabA.alerting()).toBe(true);
  });

  it('works within the tab when storage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const tabA = await tab();
    expect(tabA.alerting()).toBe(true);

    setMemberships([membership('@ana:hs', 1_000), membership('@me:hs', 2_000)]);
    setMemberships([membership('@ana:hs', 1_000)]);
    expect(tabA.alerting()).toBe(false);

    setMemberships([membership('@ana:hs', 9_000)]);
    expect(tabA.alerting()).toBe(true);
    tabA.select('room');
    tabA.select(null);
    expect(tabA.alerting()).toBe(false);
  });
});
