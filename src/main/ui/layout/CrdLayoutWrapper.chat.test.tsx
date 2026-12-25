import { MockedProvider } from '@apollo/client/testing';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { CookiesProvider } from 'react-cookie';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAppearance } from '@/core/appearance/appearance';
import { GlobalStateProvider } from '@/core/state/GlobalStateProvider';
import { FullscreenEditorProvider, useRegisterFullscreenEditor } from '@/core/ui/fullscreen/FullscreenEditorContext';
import { UnifiedChatLauncher } from '@/main/crdPages/unifiedChat/UnifiedChatLauncher';
import { UserMessagingProvider } from '@/main/userMessaging/UserMessagingContext';
import { runAppearanceScript } from '@/test/runAppearanceScript';
import { CrdLayoutWrapper } from './CrdLayoutWrapper';

const mocks = vi.hoisted(() => ({
  actor: {
    id: 'member',
    about: {
      displayName: 'Registered member',
      avatar: [{ namespace: 'profile', name: 'avatar', value: { file_id: 'viewer-avatar' } }],
    },
  },
  signedIn: true,
  messagingAvailable: true,
  logo: undefined as string | undefined,
  trackChatOpen: vi.fn(),
}));

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({
    data: {
      viewer: { actor: mocks.signedIn ? mocks.actor : null, session: { authenticated: mocks.signedIn } },
      config: { logo: mocks.logo },
    },
  }),
}));
// The header's user menu reads the current user as NativeCurrentUserProvider maps the Viewer (useCrdUser).
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', async () => {
  const { aboutImage } = await import('@/domain/common/visual/v2/aboutImage');
  return {
    useCurrentUserContext: () => ({
      isAuthenticated: mocks.signedIn,
      platformRoles: [],
      userModel:
        mocks.signedIn && mocks.messagingAvailable
          ? {
              id: mocks.actor.id,
              profile: { displayName: mocks.actor.about.displayName, avatar: aboutImage(mocks.actor.about, 'avatar') },
            }
          : null,
    }),
  };
});
vi.mock('@/crd/primitives/avatar', async importOriginal => ({
  ...(await importOriginal<typeof import('@/crd/primitives/avatar')>()),
  AvatarImage: ({ src, alt }: { src?: string; alt?: string }) => (src ? <img src={src} alt={alt ?? ''} /> : null),
}));
vi.mock('@/core/analytics/events/unifiedChat', () => ({ trackChatOpen: mocks.trackChatOpen }));
// The second-factor reminder is not under test here; it reads the requirement through Apollo.
vi.mock('@/main/ui/layout/useSecondFactorReminder', () => ({
  useSecondFactorReminder: () => ({ visible: false, secondWayNeeded: false, securityHref: '', dismiss: () => {} }),
}));
vi.mock('@/main/userMessaging/useUnreadConversationsCount', () => ({
  useUnreadConversationsCount: () => 2,
  useNativeConversationRooms: () => ({ client: null, rooms: [], direct: undefined, isLoading: false }),
}));
vi.mock('@/main/crdPages/unifiedChat/useChatDeepLink', async importOriginal => ({
  ...(await importOriginal<typeof import('@/main/crdPages/unifiedChat/useChatDeepLink')>()),
  useChatDeepLinkOpen: () => {},
}));
// The header's pending-invitations badge and dialog (root.tsx mounts their provider) are not under test here.
vi.mock('@/domain/community/pendingMembership/PendingMembershipsDialogContext', () => ({
  PendingMembershipsDialogType: { PendingMembershipsList: 'list' },
  usePendingMembershipsDialog: () => ({ setOpenDialog: vi.fn() }),
}));
vi.mock('@/domain/community/pendingMembership/usePendingInvitationsCount', () => ({
  usePendingInvitationsCount: () => ({ count: 0 }),
}));
vi.mock('@/main/crdPages/unifiedChat/UnifiedChatPanelConnector', () => ({
  UnifiedChatPanelConnector: () => <div role="dialog" aria-label="Messages" />,
}));

function ChatEntryPoints({ fullscreen = false }: { fullscreen?: boolean }) {
  useRegisterFullscreenEditor(fullscreen);
  return (
    // As root.tsx: the wrapper's other header pieces (search, the memo-signing return and its notifications, cookie
    // settings) read through Apollo, the global state and the cookies provider.
    <CookiesProvider>
      <MockedProvider>
        <GlobalStateProvider>
          <MemoryRouter>
            <UserMessagingProvider>
              <CrdLayoutWrapper>Page content</CrdLayoutWrapper>
              <UnifiedChatLauncher hidden={fullscreen} />
            </UserMessagingProvider>
          </MemoryRouter>
        </GlobalStateProvider>
      </MockedProvider>
    </CookiesProvider>
  );
}

describe('native chat header action', () => {
  afterEach(() => {
    mocks.signedIn = true;
    mocks.messagingAvailable = true;
    mocks.logo = undefined;
  });

  it('the header shows the configured seasonal logo', () => {
    mocks.logo = 'halloween';
    const { unmount } = render(<ChatEntryPoints />);
    const seasonal = screen.getByRole('link', { name: 'header.home' });
    expect(seasonal.querySelector('img[src="/logo-seasonal/halloween.svg"]')).not.toBeNull();
    unmount();

    mocks.logo = undefined;
    render(<ChatEntryPoints />);
    const standard = screen.getByRole('link', { name: 'header.home' });
    expect(standard.querySelector('svg')).not.toBeNull();
    expect(standard.querySelector('img')).toBeNull();
  });

  it('renders the signed-in viewer avatar using the file id in the avatar facet', () => {
    render(<ChatEntryPoints />);
    expect(screen.getByRole('img', { name: 'Registered member' })).toHaveAttribute('src', '/api/files/viewer-avatar');
  });

  it('opens the same panel that the floating button controls for a linked actor with no beta role', async () => {
    render(<ChatEntryPoints />);
    expect(screen.getByText('header.unreadMessages')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'launcher.open' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Messages' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'header.messages' }));
    expect(screen.getByText('Page content')).toBeInTheDocument();
    expect(await screen.findByRole('dialog', { name: 'Messages' })).toBeInTheDocument();
    expect(mocks.trackChatOpen).toHaveBeenCalledWith('headerIcon');

    fireEvent.click(screen.getByRole('button', { name: 'launcher.close' }));
    expect(screen.queryByRole('dialog', { name: 'Messages' })).not.toBeInTheDocument();
  });

  it('hides the header Messages action while an immersive editor is open', () => {
    render(
      <FullscreenEditorProvider>
        <ChatEntryPoints fullscreen={true} />
      </FullscreenEditorProvider>
    );
    expect(screen.queryByRole('button', { name: 'header.messages' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'header.messages' })).not.toBeInTheDocument();
  });

  it.each([
    { viewer: 'signed-out', signedIn: false },
    { viewer: 'authenticated without native messaging', signedIn: true },
  ])('hides both chat entries for a $viewer viewer', ({ signedIn }) => {
    mocks.signedIn = signedIn;
    mocks.messagingAvailable = false;
    render(<ChatEntryPoints />);
    expect(screen.queryByRole('button', { name: 'header.messages' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'header.messages' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'launcher.open' })).not.toBeInTheDocument();
  });
});

describe('appearance in the profile menu', () => {
  const openProfileMenu = () => {
    fireEvent.click(screen.getByRole('button', { name: /Registered member/ }));
    return screen.getByRole('menu');
  };
  const openAppearance = () =>
    fireEvent.click(within(openProfileMenu()).getByRole('menuitem', { name: /header\.appearance/ }));

  beforeEach(() => runAppearanceScript());
  afterEach(() => {
    vi.unstubAllGlobals();
    setAppearance('system');
  });

  it('choosing Dark in the profile menu makes the page dark and marks it', () => {
    render(<ChatEntryPoints />);
    openAppearance();
    expect(screen.getByRole('menuitemradio', { name: 'header.appearanceSystem' })).toBeChecked();

    fireEvent.click(screen.getByRole('menuitemradio', { name: 'header.appearanceDark' }));
    expect(document.documentElement).toHaveClass('dark');

    openAppearance();
    expect(screen.getByRole('menuitemradio', { name: 'header.appearanceDark' })).toBeChecked();
  });

  it('has no Appearance entry in the app', () => {
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    render(<ChatEntryPoints />);

    expect(within(openProfileMenu()).queryByRole('menuitem', { name: /header\.appearance/ })).not.toBeInTheDocument();
  });
});
