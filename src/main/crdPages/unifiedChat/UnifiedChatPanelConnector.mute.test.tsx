import { act, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedConversation } from './dataMapper';
import { UnifiedChatPanelConnector } from './UnifiedChatPanelConnector';

const mute = vi.hoisted(() => ({
  client: {} as object | null,
  toggleMute: vi.fn(),
  notify: vi.fn(),
  conversations: [] as UnifiedConversation[],
  selectedId: null as string | null,
}));
vi.mock('@/main/crdPages/space/hooks/useMentionableContributors', () => ({
  useMentionableContributors: () => ({ searchMentions: async () => [], mentionedUsers: () => [] }),
}));
vi.mock('@/core/matrix/activeClient', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/matrix/activeClient')>()),
  useMatrixClient: () => mute.client,
}));
vi.mock('@/main/userMessaging/matrix/useMatrixPresence', () => ({
  useOwnStatusMessage: () => ({ statusMessage: '', setStatusMessage: vi.fn() }),
}));
vi.mock('@/main/userMessaging/matrix/useShowOnlinePreference', () => ({
  useShowOnlinePreference: () => ({ showOnline: true, setShowOnline: vi.fn() }),
}));
vi.mock('@/main/userMessaging/matrix/conversationSummaryStore', async importOriginal => ({
  ...(await importOriginal<typeof import('@/main/userMessaging/matrix/conversationSummaryStore')>()),
  storeFor: () => ({ toggleMute: mute.toggleMute }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => mute.notify }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
vi.mock('@/main/userMessaging/useChatSound', () => ({
  useChatSound: () => ({ enabled: true, setEnabled: vi.fn() }),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: { id: 'me' } }),
}));
vi.mock('@/main/userMessaging/ConversationDraftsContext', () => ({
  useConversationDrafts: () => ({ drafts: {}, getDraft: () => '', setDraft: vi.fn(), clearDraft: vi.fn() }),
}));
vi.mock('@/main/userMessaging/UserMessagingContext', () => ({
  useUserMessagingContext: () => ({
    isOpen: true,
    setIsOpen: vi.fn(),
    selectedConversationId: mute.selectedId,
    setSelectedConversationId: vi.fn(),
    setSelectedRoomId: vi.fn(),
    newlyCreatedConversationId: null,
    setNewlyCreatedConversationId: vi.fn(),
  }),
}));
vi.mock('./UnifiedChatProvider', () => ({ useUnifiedChatContext: () => ({ guidanceVcId: undefined }) }));
vi.mock('./useChatDeepLink', () => ({ useChatDeepLinkSelect: vi.fn() }));
vi.mock('./useGroupSettings', () => ({ useGroupSettings: () => ({}) }));
vi.mock('./useGuidanceResponseState', () => ({ useGuidanceResponseState: () => ({ awaiting: false }) }));
vi.mock('./useNewChat', () => ({ useNewChat: () => ({}) }));
vi.mock('./useUnifiedConversations', () => ({
  useUnifiedConversations: () => ({ conversations: mute.conversations, isLoading: false }),
}));
vi.mock('@/main/userMessaging/useConversationMessages', () => ({
  useConversationMessages: () => ({ messages: [], isLoading: false }),
}));
vi.mock('./useUnifiedConversationView', () => ({ useUnifiedConversationView: () => ({}) }));
vi.mock('@/main/userMessaging/calls/useCallEligibility', async importOriginal => ({
  ...(await importOriginal<typeof import('@/main/userMessaging/calls/useCallEligibility')>()),
  useCallEligibility: () => ({ eligible: false, matrixRoomId: null }),
  useCallsShown: () => false,
}));
vi.mock('@/main/userMessaging/matrix/useActorProfiles', () => ({ useActorProfiles: () => new Map() }));
vi.mock('@/main/userMessaging/calls/useRoomCallSession', () => ({ useRoomCallSession: () => ({}) }));
vi.mock('@/main/userMessaging/calls/useActiveCallRooms', () => ({ useLiveCalls: () => new Map() }));
vi.mock('./ConversationThread', () => ({ ConversationThread: () => null }));

type ListProps = { onToggleMute: (id: string) => void };
let listProps: ListProps;
vi.mock('@/crd/components/chat/ChatConversationList', () => ({
  ChatConversationList: (props: ListProps) => {
    listProps = props;
    return null;
  },
}));
type MenuProps = { muteLabel: string; onToggleMute: () => void; onLeave?: () => void };
let menuProps: MenuProps | undefined;
vi.mock('@/crd/components/chat/ChatOptionsMenu', () => ({
  ChatOptionsMenu: (props: MenuProps) => {
    menuProps = props;
    return null;
  },
}));
vi.mock('@/crd/components/chat/ChatPanel', () => ({
  ChatPanel: ({ children, optionsMenu }: { children: ReactNode; optionsMenu?: (toggles: object) => ReactNode }) => (
    <>
      {optionsMenu?.({})}
      {children}
    </>
  ),
}));
vi.mock('@/crd/components/chat/ConversationAvatar', () => ({ ConversationAvatar: () => null }));
vi.mock('@/crd/components/chat/GroupSettingsDialog', () => ({ GroupSettingsDialog: () => null }));
vi.mock('@/crd/components/chat/GuidanceInfoDialog', () => ({ GuidanceInfoDialog: () => null }));
vi.mock('@/crd/components/chat/NewChatDialog', () => ({ NewChatDialog: () => null }));
vi.mock('@/crd/components/common/ImageCropDialog', () => ({ ImageCropDialog: () => null }));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));

const conversation = (id: string): UnifiedConversation => ({
  id,
  roomId: `room-${id}`,
  isGroup: false,
  unreadCount: 0,
  createdDate: new Date(1),
  members: [],
  isGuidance: false,
  pinned: false,
  userPinned: false,
  userMuted: false,
});

describe('UnifiedChatPanelConnector muting', () => {
  beforeEach(() => {
    mute.client = {};
    mute.toggleMute.mockReset();
    mute.notify.mockReset();
    mute.conversations = [conversation('newer'), conversation('older')];
    mute.selectedId = null;
    menuProps = undefined;
  });

  it("toggles the mute of the conversation's room in the summary store", async () => {
    mute.toggleMute.mockResolvedValue(undefined);
    render(<UnifiedChatPanelConnector />);

    await act(async () => listProps.onToggleMute('older'));

    expect(mute.toggleMute).toHaveBeenCalledExactlyOnceWith('room-older');
    expect(mute.notify).not.toHaveBeenCalled();
  });

  it('shows exactly one error toast when the toggle is rejected', async () => {
    mute.toggleMute.mockRejectedValue(new Error('refused'));
    render(<UnifiedChatPanelConnector />);

    await act(async () => listProps.onToggleMute('older'));

    expect(mute.notify).toHaveBeenCalledExactlyOnceWith('list.muteError', 'error');
  });

  it('shows one error toast and writes nothing without a Matrix session', () => {
    mute.client = null;
    render(<UnifiedChatPanelConnector />);

    expect(() => act(() => listProps.onToggleMute('older'))).not.toThrow();

    expect(mute.toggleMute).not.toHaveBeenCalled();
    expect(mute.notify).toHaveBeenCalledExactlyOnceWith('list.muteError', 'error');
  });

  it("the open 1:1 chat's header menu offers Unmute when muted and toggles that conversation's room", async () => {
    mute.toggleMute.mockResolvedValue(undefined);
    mute.conversations = [conversation('newer'), { ...conversation('older'), userMuted: true }];
    mute.selectedId = 'older';
    render(<UnifiedChatPanelConnector />);

    expect(menuProps?.muteLabel).toBe('list.unmute');
    expect(menuProps?.onLeave).toBeUndefined();
    await act(async () => menuProps?.onToggleMute());

    expect(mute.toggleMute).toHaveBeenCalledExactlyOnceWith('room-older');
  });
});
