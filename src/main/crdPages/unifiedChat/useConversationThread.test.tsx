import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedConversation } from './dataMapper';
import { useConversationThread } from './useConversationThread';

const harness = vi.hoisted(() => ({
  readMarkers: vi.fn((_roomId: string, _fullyRead: string, _read: string) => Promise.resolve({})),
  newest: '$1',
}));
const client = { setRoomReadMarkersHttpRequest: harness.readMarkers };

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => client }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({ useResetGuidanceConversationMutation: () => [vi.fn()] }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: { id: 'me' } }),
}));
vi.mock('@/main/crdPages/space/hooks/useMentionableContributors', () => ({
  useMentionableContributors: () => ({ searchMentions: vi.fn() }),
}));
vi.mock('@/main/userMessaging/matrix/matrixRooms', async importOriginal => ({
  ...(await importOriginal<typeof import('@/main/userMessaging/matrix/matrixRooms')>()),
  nativeMatrixId: (id: string) => `!${id}:hs`,
}));
vi.mock('@/main/userMessaging/useConversationMessages', () => ({
  useConversationMessages: () => ({ messages: [], readUpToEventId: harness.newest, isLoading: false }),
}));

const conversation: UnifiedConversation = {
  id: 'c1',
  roomId: 'room-1',
  isGroup: true,
  isGuidance: false,
  pinned: false,
  userPinned: false,
  userMuted: false,
  unreadCount: 0,
  createdDate: new Date(0),
  members: [],
};

const renderThread = (inView: boolean) =>
  renderHook(props => useConversationThread('c1', conversation, props.inView), { initialProps: { inView } });

describe('useConversationThread read marker', () => {
  beforeEach(() => {
    harness.readMarkers.mockClear();
    harness.newest = '$1';
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  });

  it('marks the newest message read once when the thread comes into view, and not before', () => {
    const { rerender } = renderThread(false);
    harness.newest = '$2';
    rerender({ inView: false });
    expect(harness.readMarkers).not.toHaveBeenCalled();

    rerender({ inView: true });
    expect(harness.readMarkers).toHaveBeenCalledExactlyOnceWith('!room-1:hs', '$2', '$2');
  });

  it('marks nothing read in view while the document is not active', () => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    renderThread(true);
    expect(harness.readMarkers).not.toHaveBeenCalled();
  });

  it('marks nothing that arrives while the reader has scrolled up in view', () => {
    const { result, rerender } = renderThread(true);
    act(() => result.current.threadProps.onFollowingChange(false));
    harness.readMarkers.mockClear();

    harness.newest = '$2';
    rerender({ inView: true });
    expect(harness.readMarkers).not.toHaveBeenCalled();

    act(() => result.current.threadProps.onFollowingChange(true));
    expect(harness.readMarkers).toHaveBeenCalledExactlyOnceWith('!room-1:hs', '$2', '$2');
  });
});
