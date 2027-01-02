import { act, fireEvent, render } from '@testing-library/react';
import { createClient, type MatrixClient } from 'matrix-js-sdk';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConversationDraftsProvider, useConversationDrafts } from '@/main/userMessaging/ConversationDraftsContext';
import { closeCall, getCallOverlay, openCall } from '@/main/userMessaging/calls/callOverlayStore';
import { UnifiedChatPanelConnector } from './UnifiedChatPanelConnector';

const notifyMock = vi.fn();
const conversation = { id: 'c1', roomId: 'room-1', members: [], isGuidance: false, isGroup: false };
const state = {
  selectedRoomId: null as string | null,
  newlyCreatedConversationId: null as string | null,
  conversations: [conversation],
  renders: 0,
};
const activeMatrix = vi.hoisted(() => ({ client: null as MatrixClient | null }));
vi.mock('@/core/matrix/activeClient', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/matrix/activeClient')>()),
  useMatrixClient: () => activeMatrix.client,
}));
vi.mock('@/main/userMessaging/calls/useActiveCallRooms', () => ({ useLiveCalls: () => new Map() }));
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
const mentions = vi.hoisted(() => ({
  rooms: [] as (string | undefined)[],
  search: async () => [],
}));
vi.mock('@/main/crdPages/space/hooks/useMentionableContributors', () => ({
  useMentionableContributors: (room: string | undefined) => {
    mentions.rooms.push(room);
    return { searchMentions: mentions.search };
  },
}));
vi.mock('./useUnifiedConversations', () => ({
  useUnifiedConversations: () => {
    state.renders += 1;
    return { conversations: state.conversations, isLoading: false };
  },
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
const loadOlder = vi.fn();
vi.mock('@/main/userMessaging/useConversationMessages', () => ({
  useConversationMessages: () => ({
    messages: [{ id: 'm1', reactions: [{ id: 'r1', emoji: '👍', sender: { id: 'me' } }] }],
    readUpToEventId: 'm1',
    isLoading: false,
    hasOlder: true,
    canSeekOlder: true,
    isLoadingOlder: false,
    loadOlder,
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
  handleRedact: removeReaction,
  handleLeaveGroup: vi.fn(),
  clearGuidance: vi.fn(),
};

type ThreadProps = {
  roomId?: string;
  messagesLoading: boolean;
  isSending: boolean;
  canReply?: boolean;
  mentionSearch?: unknown;
  mentionUnresolved?: boolean;
  onDraftChange?: (value: string) => void;
  sendEvent: (
    text: string,
    attachmentUpload?: unknown,
    replyToEventId?: string,
    replacesEventId?: string,
    alreadyMentioned?: readonly string[]
  ) => Promise<boolean | undefined>;
  onAddReaction: (id: string, emoji: string) => void;
  onRemoveReaction: (id: string, e: string) => void;
  onDelete?: (id: string) => void;
  messages: { id: string; deleted?: boolean; reactions: unknown[] }[];
  onFollowingChange: (following: boolean) => void;
  hasOlder?: boolean;
  isLoadingOlder?: boolean;
  onLoadOlder?: () => void;
  canSeekOlder?: boolean;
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
type DialogProps = { title: string; loading?: boolean; onConfirm: () => unknown };
const dialogs = new Map<string, DialogProps>();
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({
  ConfirmationDialog: (props: DialogProps) => {
    dialogs.set(props.title, props);
    return null;
  },
}));

describe('UnifiedChatPanelConnector', () => {
  beforeEach(() => {
    notifyMock.mockClear();
    send.mockReset().mockResolvedValue(true);
    state.conversations = [conversation];
    state.selectedRoomId = null;
    state.newlyCreatedConversationId = null;
  });

  it('keeps a just-created room until the open thread can send', async () => {
    state.conversations = [];
    state.selectedRoomId = conversation.roomId;
    state.newlyCreatedConversationId = conversation.id;
    const { rerender } = render(<UnifiedChatPanelConnector />);

    expect(threadProps).toMatchObject({
      roomId: conversation.roomId,
      messagesLoading: true,
      isSending: true,
    });
    expect(send).not.toHaveBeenCalled();

    state.conversations = [conversation];
    rerender(<UnifiedChatPanelConnector />);
    expect(threadProps).toMatchObject({
      roomId: conversation.roomId,
      messagesLoading: false,
      isSending: false,
    });
    await expect(threadProps.sendEvent('First message')).resolves.toBe(true);
    expect(send).toHaveBeenCalledExactlyOnceWith(conversation.roomId, 'First message');
  });

  // Each render of the connector rebuilds every message of the open thread.
  it('does not render again when a draft changes', () => {
    const Composer = () => {
      const { setDraft } = useConversationDrafts();
      return (
        <button type="button" onClick={() => setDraft(conversation.id, 'h')}>
          type
        </button>
      );
    };
    const { getByText } = render(
      <ConversationDraftsProvider>
        <Composer />
        <UnifiedChatPanelConnector />
      </ConversationDraftsProvider>
    );
    const rendersBefore = state.renders;
    fireEvent.click(getByText('type'));
    expect(state.renders).toBe(rendersBefore);
  });

  it('lets the open thread ask for older messages, and seek an unloaded quote as far as the timeline allows', () => {
    render(<UnifiedChatPanelConnector />);
    expect(threadProps).toMatchObject({
      hasOlder: true,
      isLoadingOlder: false,
      onLoadOlder: loadOlder,
      canSeekOlder: true,
    });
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

  it('enables native replies in a conversation and omits the action in guidance', () => {
    const { rerender } = render(<UnifiedChatPanelConnector />);
    expect(threadProps.canReply).toBe(true);
    state.conversations = [{ ...conversation, isGuidance: true }];
    rerender(<UnifiedChatPanelConnector />);
    expect(threadProps.canReply).toBe(false);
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

  it('shows a message as deleted while its deletion is sent, sends it once, and restores it when refused', async () => {
    let reject: (reason: Error) => void = () => {};
    removeReaction.mockClear().mockReturnValue(new Promise<void>((_, rej) => (reject = rej)));
    render(<UnifiedChatPanelConnector />);

    act(() => threadProps.onDelete?.('m1'));
    expect(threadProps.messages[0]).toMatchObject({ id: 'm1', deleted: true, reactions: [] });
    act(() => threadProps.onDelete?.('m1'));
    expect(removeReaction).toHaveBeenCalledExactlyOnceWith('m1');

    await act(async () => reject(new Error('refused')));
    expect(notifyMock).toHaveBeenCalledWith('apollo.errors.generic', 'error');
    expect(threadProps.messages[0]).toMatchObject({ id: 'm1', reactions: [{ id: 'r1' }] });
    expect(threadProps.messages[0].deleted).toBeUndefined();
  });
});

describe('UnifiedChatPanelConnector guidance clear', () => {
  afterEach(() => {
    state.conversations = [conversation];
  });

  it('a refused clear shows the generic error and ends the clearing state', async () => {
    let reject: (reason: Error) => void = () => {};
    view.clearGuidance.mockReturnValue(new Promise<void>((_, rej) => (reject = rej)));
    state.conversations = [{ ...conversation, isGuidance: true }];
    render(<UnifiedChatPanelConnector />);
    const clearDialog = () => dialogs.get('guidance.clearConfirm.title');

    act(() => {
      clearDialog()?.onConfirm();
    });
    expect(view.clearGuidance).toHaveBeenCalledExactlyOnceWith(conversation.roomId);
    expect(clearDialog()?.loading).toBe(true);
    await act(async () => reject(new Error('refused')));

    expect(notifyMock).toHaveBeenCalledWith('apollo.errors.generic', 'error');
    expect(clearDialog()?.loading).toBe(false);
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

  it('writes no read marker while a call open in this tab covers the panel, and does once it is over', () => {
    openCall({ conversationId: 'c1', matrixRoomId: '!room-1:hs', intent: 'start_call' });
    readMarker.mockClear();
    render(<UnifiedChatPanelConnector />);
    expect(readMarker).toHaveBeenCalledWith(null);
    expect(readMarker).not.toHaveBeenCalledWith('m1');

    act(() => closeCall(getCallOverlay()?.widgetId ?? ''));
    expect(readMarker).toHaveBeenLastCalledWith('m1');
  });
});

describe('UnifiedChatPanelConnector replies', () => {
  it('sends the replied-to message with the text, and none once the reply is dropped', async () => {
    view.handleSendMessage.mockClear();
    render(<UnifiedChatPanelConnector />);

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

describe('UnifiedChatPanelConnector mentions', () => {
  beforeEach(() => {
    mentions.rooms.length = 0;
    view.handleSendMessage.mockClear();
    activeMatrix.client = null;
  });

  const actor = '0b6f5a1e-2c3d-4e5f-8a9b-0c1d2e3f4a5b';

  it('sends a group draft as the name, with its pill and its actor', async () => {
    state.conversations = [{ ...conversation, isGroup: true }];
    activeMatrix.client = createClient({ baseUrl: 'https://matrix.test', userId: '@me:hs' });
    render(<UnifiedChatPanelConnector />);

    expect(mentions.rooms[mentions.rooms.length - 1]).toBe('room-1');
    expect(threadProps.mentionSearch).toBe(mentions.search);
    await act(async () => {
      await threadProps.sendEvent(`hi [@Ann](${actor})`, undefined, 'm1');
    });
    expect(view.handleSendMessage).toHaveBeenLastCalledWith('hi @Ann', undefined, 'm1', {
      formattedBody: `hi <a href="https://matrix.to/#/@${actor}:hs">Ann</a>`,
      userIds: [`@${actor}:hs`],
    });
    expect(threadProps.mentionUnresolved).toBe(false);
  });

  it('sends a group message with no mention as plain text', async () => {
    state.conversations = [{ ...conversation, isGroup: true }];
    activeMatrix.client = createClient({ baseUrl: 'https://matrix.test', userId: '@me:hs' });
    render(<UnifiedChatPanelConnector />);

    await act(async () => {
      await threadProps.sendEvent('hi **all**');
    });
    expect(view.handleSendMessage).toHaveBeenLastCalledWith('hi **all**', undefined, undefined, undefined);
  });

  it.each([
    ['a draft saved in the old form', `hi [@Ann](/user/ann#alkemio-mention=${actor})`],
    ['a mention that is not a picked actor', 'hi [@Ann](/user/ann)'],
  ])('does not send %s, and asks to pick the mention again until the next send', async (_name, draft) => {
    state.conversations = [{ ...conversation, isGroup: true }];
    activeMatrix.client = createClient({ baseUrl: 'https://matrix.test', userId: '@me:hs' });
    render(<UnifiedChatPanelConnector />);

    let sent: unknown;
    await act(async () => {
      sent = await threadProps.sendEvent(draft);
    });
    expect(sent).toBe(false);
    expect(view.handleSendMessage).not.toHaveBeenCalled();
    expect(threadProps.mentionUnresolved).toBe(true);

    await act(async () => {
      await threadProps.sendEvent('hi Ann');
    });
    expect(view.handleSendMessage).toHaveBeenCalledOnce();
    expect(threadProps.mentionUnresolved).toBe(false);
  });

  it('stops asking to pick the mention again once the draft is changed', async () => {
    state.conversations = [{ ...conversation, isGroup: true }];
    activeMatrix.client = createClient({ baseUrl: 'https://matrix.test', userId: '@me:hs' });
    render(<UnifiedChatPanelConnector />);

    await act(async () => {
      await threadProps.sendEvent('hi [@Ann](/user/ann)');
    });
    expect(threadProps.mentionUnresolved).toBe(true);

    act(() => threadProps.onDraftChange?.('hi '));
    expect(threadProps.mentionUnresolved).toBe(false);
    expect(view.handleSendMessage).not.toHaveBeenCalled();
  });

  it('a 1:1 thread offers and sends no mentions even with a known profile link', async () => {
    state.conversations = [conversation];
    render(<UnifiedChatPanelConnector />);

    expect(mentions.rooms[mentions.rooms.length - 1]).toBeUndefined();
    expect(threadProps.mentionSearch).toBeUndefined();
    await act(async () => {
      await threadProps.sendEvent('hi [@Ann](/user/ann)');
    });
    expect(view.handleSendMessage).toHaveBeenLastCalledWith('hi [@Ann](/user/ann)', undefined, undefined);
  });

  it('an edit carries its mentions as a new message does, and no media or reply', async () => {
    state.conversations = [{ ...conversation, isGroup: true }];
    activeMatrix.client = createClient({ baseUrl: 'https://matrix.test', userId: '@me:hs' });
    render(<UnifiedChatPanelConnector />);

    await act(async () => {
      await threadProps.sendEvent(`hi [@Ann](${actor})`, { id: 'file' }, 'm1', '$orig', ['@old:hs']);
    });
    expect(view.handleSendMessage).toHaveBeenCalledExactlyOnceWith(
      'hi @Ann',
      undefined,
      undefined,
      { formattedBody: `hi <a href="https://matrix.to/#/@${actor}:hs">Ann</a>`, userIds: [`@${actor}:hs`] },
      '$orig',
      ['@old:hs']
    );
  });

  it('an edit whose mention is not a picked actor is not sent', async () => {
    state.conversations = [{ ...conversation, isGroup: true }];
    activeMatrix.client = createClient({ baseUrl: 'https://matrix.test', userId: '@me:hs' });
    render(<UnifiedChatPanelConnector />);

    await act(async () => {
      await expect(threadProps.sendEvent('hi [@Ann](/user/ann)', undefined, undefined, '$orig')).resolves.toBe(false);
    });
    expect(view.handleSendMessage).not.toHaveBeenCalled();
    expect(threadProps.mentionUnresolved).toBe(true);
  });

  it('an edit in a 1:1 conversation is sent as a replacement', async () => {
    state.conversations = [conversation];
    render(<UnifiedChatPanelConnector />);
    await act(async () => {
      await threadProps.sendEvent('fixed', undefined, undefined, '$orig');
    });
    expect(view.handleSendMessage).toHaveBeenCalledExactlyOnceWith(
      'fixed',
      undefined,
      undefined,
      undefined,
      '$orig',
      undefined
    );
  });
});
