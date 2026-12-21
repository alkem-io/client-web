import { act, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedConversation } from './dataMapper';
import { UnifiedChatPanelConnector } from './UnifiedChatPanelConnector';

const copy = vi.hoisted(() => ({
  client: {} as object | null,
  notify: vi.fn(),
  conversations: [] as UnifiedConversation[],
}));
vi.mock('@/core/matrix/activeClient', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/matrix/activeClient')>()),
  useMatrixClient: () => copy.client,
}));
vi.mock('@/main/userMessaging/matrix/useMatrixPresence', () => ({
  useOwnStatusMessage: () => ({ statusMessage: '', setStatusMessage: vi.fn() }),
}));
vi.mock('@/main/userMessaging/matrix/useShowOnlinePreference', () => ({
  useShowOnlinePreference: () => ({ showOnline: true, setShowOnline: vi.fn() }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => copy.notify }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
vi.mock('@/main/userMessaging/useChatSound', () => ({
  useChatSound: () => ({ enabled: true, setEnabled: vi.fn() }),
}));
vi.mock('@/main/crdPages/space/hooks/useMentionableContributors', () => ({
  useMentionableContributors: () => ({ searchMentions: async () => [], mentionedUsers: () => [] }),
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
    selectedConversationId: null,
    setSelectedConversationId: vi.fn(),
    setSelectedRoomId: vi.fn(),
    newlyCreatedConversationId: null,
    setNewlyCreatedConversationId: vi.fn(),
  }),
}));
vi.mock('./UnifiedChatProvider', () => ({ useUnifiedChatContext: () => ({ guidanceVcId: undefined }) }));
vi.mock('./useChatDeepLink', async importOriginal => ({
  ...(await importOriginal<typeof import('./useChatDeepLink')>()),
  useChatDeepLinkSelect: vi.fn(),
}));
vi.mock('./useGroupSettings', () => ({ useGroupSettings: () => ({}) }));
vi.mock('./useGuidanceResponseState', () => ({ useGuidanceResponseState: () => ({ awaiting: false }) }));
vi.mock('./useNewChat', () => ({ useNewChat: () => ({}) }));
vi.mock('./useUnifiedConversations', () => ({
  useUnifiedConversations: () => ({ conversations: copy.conversations, isLoading: false }),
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

type ListProps = { onCopyLink: (id: string) => void };
let listProps: ListProps;
vi.mock('@/crd/components/chat/ChatConversationList', () => ({
  ChatConversationList: (props: ListProps) => {
    listProps = props;
    return null;
  },
}));
vi.mock('@/crd/components/chat/ChatPanel', () => ({ ChatPanel: ({ children }: { children: ReactNode }) => children }));
vi.mock('@/crd/components/chat/ConversationAvatar', () => ({ ConversationAvatar: () => null }));
vi.mock('@/crd/components/chat/GroupSettingsDialog', () => ({ GroupSettingsDialog: () => null }));
vi.mock('@/crd/components/chat/GuidanceInfoDialog', () => ({ GuidanceInfoDialog: () => null }));
vi.mock('@/crd/components/chat/NewChatDialog', () => ({ NewChatDialog: () => null }));
vi.mock('@/crd/components/common/ImageCropDialog', () => ({ ImageCropDialog: () => null }));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));

const conversation = (id: string): UnifiedConversation => ({
  id,
  roomId: id,
  isGroup: false,
  unreadCount: 0,
  createdDate: new Date(1),
  members: [],
  isGuidance: false,
  pinned: false,
  userPinned: false,
  userMuted: false,
});

const setClipboard = (clipboard: Pick<Clipboard, 'writeText'> | undefined) =>
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });

describe('UnifiedChatPanelConnector copy link', () => {
  const writeText = vi.fn();

  beforeEach(() => {
    writeText.mockReset();
    copy.notify.mockReset();
    copy.conversations = [conversation('room-1')];
    setClipboard({ writeText });
  });

  afterEach(() => setClipboard(undefined));

  it('writes the chat deep link the backend sends in notifications and confirms it', async () => {
    writeText.mockResolvedValue(undefined);
    render(<UnifiedChatPanelConnector />);

    await act(async () => listProps.onCopyLink('room-1'));

    expect(writeText).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/?chat=room-1`);
    expect(copy.notify).toHaveBeenCalledExactlyOnceWith('list.linkCopied', 'success');
  });

  it('shows exactly one error toast when the write is rejected', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    render(<UnifiedChatPanelConnector />);

    await act(async () => listProps.onCopyLink('room-1'));

    expect(copy.notify).toHaveBeenCalledExactlyOnceWith('list.copyLinkError', 'error');
  });

  it('shows exactly one error toast when there is no clipboard', () => {
    setClipboard(undefined);
    render(<UnifiedChatPanelConnector />);

    act(() => listProps.onCopyLink('room-1'));

    expect(copy.notify).toHaveBeenCalledExactlyOnceWith('list.copyLinkError', 'error');
  });
});
