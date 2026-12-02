import { act, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UnifiedChatPanelConnector } from './UnifiedChatPanelConnector';

const notifyMock = vi.fn();
const conversation = { id: 'c1', roomId: 'room-1', members: [], isGuidance: false, isGroup: false };
const state = {
  selectedRoomId: null as string | null,
  newlyCreatedConversationId: null as string | null,
  conversations: [conversation],
  draft: '',
};
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notifyMock }));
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
  useConversationDrafts: () => ({ drafts: {}, getDraft: () => state.draft, setDraft: vi.fn(), clearDraft: vi.fn() }),
}));
vi.mock('@/main/userMessaging/UserMessagingContext', () => ({
  useUserMessagingContext: () => ({
    isOpen: true,
    setIsOpen: vi.fn(),
    selectedConversationId: 'c1',
    selectedRoomId: state.selectedRoomId,
    newlyCreatedConversationId: state.newlyCreatedConversationId,
    setSelectedConversationId: vi.fn(),
    setSelectedRoomId: vi.fn(),
    setNewlyCreatedConversationId: vi.fn(),
  }),
}));
vi.mock('./UnifiedChatProvider', () => ({ useUnifiedChatContext: () => ({ guidanceVcId: undefined }) }));
vi.mock('./useChatDeepLink', () => ({ useChatDeepLinkSelect: vi.fn() }));
vi.mock('./useGroupSettings', () => ({ useGroupSettings: () => ({}) }));
vi.mock('./useGuidanceResponseState', () => ({ useGuidanceResponseState: () => ({ awaiting: false }) }));
vi.mock('./useNewChat', () => ({ useNewChat: () => ({}) }));
vi.mock('./useUnifiedConversations', () => ({
  useUnifiedConversations: () => ({
    conversations: state.conversations,
    isLoading: false,
  }),
}));
vi.mock('./dataMapper', () => ({
  injectGuidanceIntro: (m: unknown) => m,
  mapConversationToListItem: (c: { id: string }) => ({ id: c.id }),
  mapMembersToGroupMembers: () => [],
  mapMemberToCommentAuthor: () => ({}),
  mapMessageToChatMessage: (m: unknown) => m,
  sortUnifiedConversations: (c: unknown) => c,
  withActiveCallsFirst: (items: unknown) => items,
}));
// The 1:1 member kinds come from the actor directory, looked up only for those who see calls.
vi.mock('@/main/userMessaging/matrix/useActorProfiles', () => ({ useActorProfiles: () => new Map() }));
const room = vi.hoisted(() => ({ isEncrypted: false as boolean | null }));
vi.mock('@/main/userMessaging/useConversationMessages', () => ({
  useConversationMessages: () => ({
    messages: [{ id: 'm1', reactions: [{ id: 'r1', emoji: '👍', sender: { id: 'me' } }] }],
    readUpToEventId: 'm1',
    isLoading: false,
    isEncrypted: room.isEncrypted,
  }),
}));

const addReaction = vi.fn();
const removeReaction = vi.fn();
const send = vi.fn();
const readMarker = vi.fn();
vi.mock('./useUnifiedConversationView', () => ({
  useUnifiedConversationView: (current: typeof conversation | null, readUpToEventId: string | null) => {
    readMarker(readUpToEventId);
    return {
      ...view,
      handleSendMessage: (message: string, ...rest: unknown[]) => {
        view.handleSendMessage(message, ...rest);
        return current ? send(current.roomId, message) : Promise.resolve(false);
      },
    };
  },
}));
const view = {
  isSending: false,
  handleSendMessage: vi.fn(),
  handleAddReaction: () => addReaction,
  handleRemoveReaction: removeReaction,
  handleLeaveGroup: vi.fn(),
  clearGuidance: vi.fn(),
};

type ThreadProps = {
  roomId?: string;
  messagesLoading: boolean;
  isSending: boolean;
  draft: string;
  canReply?: boolean;
  sendEvent: (text: string, attachmentUpload?: unknown, replyToId?: string) => Promise<boolean | undefined>;
  onAddReaction: (id: string, emoji: string) => void;
  onRemoveReaction: (id: string, e: string) => void;
  onFollowingChange: (following: boolean) => void;
};
let threadProps: ThreadProps;
vi.mock('./ConversationThread', () => ({
  ConversationThread: (props: ThreadProps) => {
    threadProps = props;
    return null;
  },
}));
vi.mock('@/crd/components/chat/ChatPanel', () => ({ ChatPanel: ({ children }: { children: ReactNode }) => children }));
vi.mock('@/crd/components/chat/ChatConversationList', () => ({ ChatConversationList: () => null }));
vi.mock('@/crd/components/chat/ConversationAvatar', () => ({ ConversationAvatar: () => null }));
vi.mock('@/crd/components/chat/GroupSettingsDialog', () => ({ GroupSettingsDialog: () => null }));
vi.mock('@/crd/components/chat/GuidanceInfoDialog', () => ({ GuidanceInfoDialog: () => null }));
vi.mock('@/crd/components/chat/NewChatDialog', () => ({ NewChatDialog: () => null }));
vi.mock('@/crd/components/common/ImageCropDialog', () => ({ ImageCropDialog: () => null }));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));

describe('UnifiedChatPanelConnector', () => {
  beforeEach(() => {
    notifyMock.mockClear();
    send.mockReset().mockResolvedValue(true);
    state.conversations = [conversation];
    state.selectedRoomId = null;
    state.newlyCreatedConversationId = null;
    state.draft = '';
  });

  it('keeps a just-created room and its draft until the open thread can send', async () => {
    state.conversations = [];
    state.selectedRoomId = conversation.roomId;
    state.newlyCreatedConversationId = conversation.id;
    state.draft = 'First message';
    const { rerender } = render(<UnifiedChatPanelConnector />);

    expect(threadProps).toMatchObject({
      roomId: conversation.roomId,
      messagesLoading: true,
      isSending: true,
      draft: 'First message',
    });
    expect(send).not.toHaveBeenCalled();

    state.conversations = [conversation];
    rerender(<UnifiedChatPanelConnector />);
    expect(threadProps).toMatchObject({
      roomId: conversation.roomId,
      messagesLoading: false,
      isSending: false,
      draft: 'First message',
    });
    await expect(threadProps.sendEvent(threadProps.draft)).resolves.toBe(true);
    expect(send).toHaveBeenCalledExactlyOnceWith(conversation.roomId, 'First message');
  });

  it('shows the generic error notification when adding a reaction is rejected', async () => {
    let reject: (reason: Error) => void = () => {};
    addReaction.mockReturnValue(new Promise<void>((_, rej) => (reject = rej)));
    render(<UnifiedChatPanelConnector />);

    threadProps.onAddReaction('m1', '👍');
    expect(notifyMock).not.toHaveBeenCalled();
    await act(async () => reject(new Error('refused')));

    expect(notifyMock).toHaveBeenCalledWith('apollo.errors.generic', 'error');
  });

  it('shows the generic error notification when removing a reaction is rejected', async () => {
    let reject: (reason: Error) => void = () => {};
    removeReaction.mockReturnValue(new Promise<void>((_, rej) => (reject = rej)));
    render(<UnifiedChatPanelConnector />);

    threadProps.onRemoveReaction('m1', '👍');
    expect(notifyMock).not.toHaveBeenCalled();
    await act(async () => reject(new Error('refused')));

    expect(notifyMock).toHaveBeenCalledWith('apollo.errors.generic', 'error');
  });
});

describe('UnifiedChatPanelConnector read marker', () => {
  it('holds the read marker while the reader has scrolled up, and releases it at the latest message', () => {
    render(<UnifiedChatPanelConnector />);
    expect(readMarker).toHaveBeenLastCalledWith('m1');

    act(() => threadProps.onFollowingChange(false));
    expect(readMarker).toHaveBeenLastCalledWith(null);

    act(() => threadProps.onFollowingChange(true));
    expect(readMarker).toHaveBeenLastCalledWith('m1');
  });
});

describe('UnifiedChatPanelConnector replies', () => {
  afterEach(() => {
    room.isEncrypted = false;
  });

  // An encrypted room's sends cannot carry a reply, so none is offered until the room is known not to be one.
  it.each([true, null])('offers no replies while the room is encrypted or not yet known (%s)', isEncrypted => {
    room.isEncrypted = isEncrypted;
    render(<UnifiedChatPanelConnector />);
    expect(threadProps.canReply).toBe(false);
  });

  it('offers replies and sends the replied-to message with the text, and none once the reply is dropped', async () => {
    view.handleSendMessage.mockClear();
    render(<UnifiedChatPanelConnector />);
    expect(threadProps.canReply).toBe(true);

    await act(async () => {
      await threadProps.sendEvent('yes', undefined, 'm1');
      await threadProps.sendEvent('and also');
    });

    expect(view.handleSendMessage.mock.calls).toEqual([
      ['yes', undefined, 'm1'],
      ['and also', undefined, undefined],
    ]);
  });
});
