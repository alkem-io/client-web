import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TooltipProvider } from '@/crd/primitives/tooltip';
import { buildUserNotificationSettingsUrl } from '@/main/routing/urlBuilders';
import { UnifiedChatPanelConnector } from './UnifiedChatPanelConnector';

// The panel and both header menus are the real ones: what is pinned here is what the header shows.

type Conversation = {
  id: string;
  roomId: string;
  members: { id: string; displayName: string }[];
  isGuidance: boolean;
  isGroup: boolean;
};

const state: { selectedConversationId: string | null; canCall: boolean } = {
  selectedConversationId: null,
  canCall: true,
};
const screenSize = { isSmallScreen: false, isMediumScreen: false, isLargeScreen: true };
const setIsOpen = vi.fn();
const navigate = vi.fn();

const members = [
  { id: 'me', displayName: 'Me' },
  { id: 'u1', displayName: 'Ann' },
];
const conversations: Conversation[] = [
  { id: 'direct', roomId: 'r-direct', isGroup: false, isGuidance: false, members },
  { id: 'group', roomId: 'r-group', isGroup: true, isGuidance: false, members },
  { id: 'guidance', roomId: 'r-guidance', isGroup: false, isGuidance: true, members },
];

vi.mock('@/crd/hooks/useMediaQuery', () => ({ useScreenSize: () => screenSize }));
vi.mock('@/main/crdPages/space/hooks/useMentionableContributors', () => ({
  useMentionableContributors: () => ({ searchMentions: async () => [], mentionedUsers: () => [] }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/main/userMessaging/useChatSound', () => ({
  useChatSound: () => ({ enabled: true, setEnabled: vi.fn() }),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/routing/useNavigate', () => ({ default: () => navigate }));
vi.mock('@/main/userMessaging/matrix/useMatrixPresence', async importOriginal => ({
  ...(await importOriginal<typeof import('@/main/userMessaging/matrix/useMatrixPresence')>()),
  useOwnStatusMessage: () => ({ statusMessage: '', setStatusMessage: vi.fn() }),
}));
vi.mock('@/main/userMessaging/matrix/useShowOnlinePreference', () => ({
  useShowOnlinePreference: () => ({ showOnline: true, setShowOnline: vi.fn() }),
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
    setIsOpen,
    selectedConversationId: state.selectedConversationId,
    setSelectedConversationId: vi.fn(),
    setSelectedRoomId: vi.fn(),
    setNewlyCreatedConversationId: vi.fn(),
  }),
}));
vi.mock('./UnifiedChatProvider', () => ({ useUnifiedChatContext: () => ({ guidanceVcId: undefined }) }));
vi.mock('./useChatDeepLink', () => ({ useChatDeepLinkSelect: vi.fn() }));
vi.mock('./useGroupSettings', () => ({
  useGroupSettings: () => ({ openDialog: vi.fn(), onOpenChange: vi.fn(), avatarUrl: '' }),
}));
vi.mock('./useGuidanceResponseState', () => ({ useGuidanceResponseState: () => ({ awaiting: false }) }));
vi.mock('./useNewChat', () => ({ useNewChat: () => ({}) }));
vi.mock('./useUnifiedConversations', () => ({
  useUnifiedConversations: () => ({ conversations, isLoading: false }),
}));
vi.mock('@/main/userMessaging/matrix/useActorProfiles', () => ({ useActorProfiles: () => new Map() }));
vi.mock('@/main/userMessaging/useConversationMessages', () => ({
  useConversationMessages: () => ({ messages: [], isLoading: false }),
}));
vi.mock('./useUnifiedConversationView', () => ({
  useUnifiedConversationView: () => ({ isSending: false, handleAddReaction: () => vi.fn() }),
}));
vi.mock('@/main/userMessaging/calls/useCallEligibility', async importOriginal => ({
  ...(await importOriginal<typeof import('@/main/userMessaging/calls/useCallEligibility')>()),
  useCallEligibility: () => ({ eligible: state.canCall, matrixRoomId: state.canCall ? '!room:hs' : null }),
  useCallsShown: () => state.canCall,
}));
vi.mock('@/main/userMessaging/calls/useRoomCallSession', () => ({
  useRoomCallSession: () => ({ participantCount: 0, participants: [] }),
}));
vi.mock('@/main/userMessaging/calls/useActiveCallRooms', () => ({ useLiveCalls: () => new Map() }));
vi.mock('./ConversationThread', () => ({ ConversationThread: () => null }));
vi.mock('@/crd/components/chat/ChatConversationList', () => ({ ChatConversationList: () => null }));
vi.mock('@/crd/components/chat/ConversationAvatar', () => ({ ConversationAvatar: () => null }));
vi.mock('@/crd/components/chat/UserPresencePopover', () => ({ UserPresencePopover: () => null }));
vi.mock('@/crd/components/chat/GroupSettingsDialog', () => ({ GroupSettingsDialog: () => null }));
vi.mock('@/crd/components/chat/GuidanceInfoDialog', () => ({ GuidanceInfoDialog: () => null }));
vi.mock('@/crd/components/chat/NewChatDialog', () => ({ NewChatDialog: () => null }));
vi.mock('@/crd/components/common/ImageCropDialog', () => ({ ImageCropDialog: () => null }));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));
vi.mock('@/crd/components/chat/SetStatusDialog', () => ({
  SetStatusDialog: ({ open }: { open: boolean }) => (open ? <div data-testid="status-dialog" /> : null),
}));

const openChat = (conversationId: string | null) => {
  state.selectedConversationId = conversationId;
  render(
    <TooltipProvider>
      <UnifiedChatPanelConnector />
    </TooltipProvider>
  );
  return userEvent.setup({ pointerEventsCheck: 0 });
};

/** The icon controls of the header, in order; a group's title is a button too, but has no aria-label. */
const headerControls = () =>
  within(screen.getByRole('banner'))
    .getAllByRole('button')
    .flatMap(button => button.getAttribute('aria-label') ?? []);

/** The open menu from top to bottom, with a separator as '|'. */
const menuRows = () =>
  Array.from(screen.getByRole('menu').children, row =>
    row.getAttribute('role') === 'separator' ? '|' : row.textContent
  );

const openMenu = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(screen.getByRole('button', { name }));

const panel = () => screen.getByRole('banner').closest('[role="dialog"]');

const generalItems = ['status.set', 'panel.settings'];

describe('UnifiedChatPanelConnector header menus', () => {
  beforeEach(() => {
    state.canCall = true;
    screenSize.isSmallScreen = false;
    setIsOpen.mockClear();
    navigate.mockClear();
  });

  it.each([
    ['a 1:1 chat', 'direct', ['list.pin', 'list.mute', '|'], []],
    ['a group chat', 'group', ['list.pin', 'list.mute', '|', 'group.settings', '|'], ['|', 'group.leave']],
  ])(
    '%s has only call, options and close, and expands and collapses from the options menu',
    async (_name, id, before, after) => {
      const user = openChat(id);
      const controls = ['thread.back', 'call.start', 'thread.options', 'launcher.close'];
      expect(headerControls()).toEqual(controls);

      await openMenu(user, 'thread.options');
      expect(menuRows()).toEqual([...before, 'panel.expand', '|', ...generalItems, ...after]);
      await user.click(screen.getByRole('menuitem', { name: 'panel.expand' }));
      expect(panel()).toHaveAttribute('data-expanded', 'true');
      expect(headerControls()).toEqual(controls);

      await openMenu(user, 'thread.options');
      expect(menuRows()).toEqual([...before, 'panel.collapse', '|', ...generalItems, ...after]);
      const collapse = screen.getByRole('menuitem', { name: 'panel.collapse' });
      expect(collapse.querySelector('svg')).toHaveClass('lucide-minimize-2');
      await user.click(collapse);
      expect(panel()).toHaveAttribute('data-expanded', 'false');
      expect(headerControls()).toEqual(controls);
    }
  );

  it('without a call to start, the header has only options and close', () => {
    state.canCall = false;
    openChat('direct');
    expect(headerControls()).toEqual(['thread.back', 'thread.options', 'launcher.close']);
  });

  it.each([
    ['1:1', 'direct', ['list.pin', 'list.mute', '|', ...generalItems]],
    ['group', 'group', ['list.pin', 'list.mute', '|', 'group.settings', '|', ...generalItems, '|', 'group.leave']],
  ])('on a small screen the %s menu has no expand item and no doubled separator', async (_name, id, rows) => {
    screenSize.isSmallScreen = true;
    const user = openChat(id);
    await openMenu(user, 'thread.options');
    expect(menuRows()).toEqual(rows);
  });

  it('set status in the options menu opens the status dialog', async () => {
    const user = openChat('direct');
    await openMenu(user, 'thread.options');
    expect(screen.queryByTestId('status-dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: 'status.set' }));
    expect(screen.getByTestId('status-dialog')).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('notification settings in the options menu closes the panel and opens the settings page', async () => {
    const user = openChat('direct');
    await openMenu(user, 'thread.options');
    await user.click(screen.getByRole('menuitem', { name: 'panel.settings' }));
    expect(setIsOpen).toHaveBeenCalledExactlyOnceWith(false);
    expect(navigate).toHaveBeenCalledExactlyOnceWith(buildUserNotificationSettingsUrl());
  });

  it('the conversation list keeps its expand, sound and gear icons', async () => {
    const user = openChat(null);
    expect(headerControls()).toEqual(['panel.expand', 'panel.muteSound', 'panel.settings', 'launcher.close']);
    await openMenu(user, 'panel.settings');
    expect(menuRows()).toEqual(generalItems);
  });

  it.each([
    ['the assistant chat', 'guidance', ['guidance.infoButton', 'guidance.clear']],
    ['a chat that is not resolved yet', 'unknown', []],
  ])('%s keeps the gear, with expand in it while collapsed', async (_name, id, actions) => {
    const user = openChat(id);
    expect(headerControls()).toEqual(['thread.back', ...actions, 'panel.settings', 'launcher.close']);
    await openMenu(user, 'panel.settings');
    expect(menuRows()).toEqual(['panel.expand', '|', ...generalItems]);

    await user.click(screen.getByRole('menuitem', { name: 'panel.expand' }));
    expect(headerControls()).toEqual(['thread.back', ...actions, 'panel.collapse', 'panel.settings', 'launcher.close']);
  });
});
