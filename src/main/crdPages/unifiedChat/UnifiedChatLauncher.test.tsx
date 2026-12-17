import { EventEmitter } from 'node:events';
import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { UnifiedChatLauncher } from './UnifiedChatLauncher';
import { UnifiedChatPanelConnector } from './UnifiedChatPanelConnector';

const messaging = {
  isEnabled: true,
  isOpen: false,
  setIsOpen: vi.fn(),
  openRequestCount: 0,
  selectedConversationId: null as string | null,
};
let syncState = 'SYNCING';
const client = Object.assign(new EventEmitter(), { getSyncState: () => syncState });

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/matrix/activeClient', () => ({
  useMatrixClient: () => client,
  useMatrixSessionEstablishing: () => false,
  useMatrixSyncState: () => 'SYNCING',
}));
vi.mock('@/crd/components/chat/FloatingChatLauncher', () => ({ FloatingChatLauncher: () => null }));
vi.mock('@/crd/hooks/useMediaQuery', () => ({ useScreenSize: () => ({ isSmallScreen: false }) }));
vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => ({ locations: { domain: 'platform.test' } }),
}));
vi.mock('@/main/userMessaging/UserMessagingContext', () => ({ useUserMessagingContext: () => messaging }));
vi.mock('@/main/userMessaging/useUnreadConversationsCount', () => ({ useUnreadConversationsCount: () => 0 }));
vi.mock('./useChatDeepLink', async importOriginal => ({
  ...(await importOriginal<typeof import('./useChatDeepLink')>()),
  useChatDeepLinkOpen: vi.fn(),
}));
vi.mock('./UnifiedChatPanelConnector', () => ({
  UnifiedChatPanelConnector: vi.fn(({ catchingUp }: { catchingUp?: boolean }) => (
    <output aria-label="panel">{String(catchingUp)}</output>
  )),
}));

const sync = (state: string) =>
  act(() => {
    syncState = state;
    client.emit('sync', state);
  });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  messaging.isOpen = false;
  messaging.selectedConversationId = null;
});

it.each([
  ['', null, ''],
  ['', 'a&b=c#d', 'a%26b%3Dc%23d'],
  ['?chat=conversation-1', 'conversation-2', 'conversation-1'],
  ['?chat=', 'conversation-2', ''],
])('opens chat on the main site from a hub (search %j, selection %j)', (search, selectedConversationId, chat) => {
  vi.stubEnv('MODE', 'production');
  vi.stubGlobal('location', { hostname: 'hub.platform.test', protocol: 'https:', search });
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  vi.mocked(UnifiedChatPanelConnector).mockClear();
  messaging.isOpen = true;
  messaging.selectedConversationId = selectedConversationId;

  render(<UnifiedChatLauncher />);

  expect(screen.getByRole('link', { name: 'panel.openOnMainSite' })).toHaveAttribute(
    'href',
    `https://platform.test/home?chat=${chat}`
  );
  expect(UnifiedChatPanelConnector).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

it('tells the panel the sync is catching up when the app resumed before the panel opened', async () => {
  const { rerender } = render(<UnifiedChatLauncher />);

  // The app comes back to the foreground (notification tap) while the panel is still closed,
  // and the session abandons its stale sync.
  sync('RECONNECTING');
  messaging.isOpen = true;
  rerender(<UnifiedChatLauncher />);
  // The panel is a lazy module: let it resolve.
  await act(async () => {
    await import('./UnifiedChatPanelConnector');
  });
  expect(screen.getByLabelText('panel').textContent).toBe('true');

  // The next completed sync ends it.
  sync('SYNCING');
  expect(screen.getByLabelText('panel').textContent).toBe('false');
});

it('mounts the panel afresh for every open request, including one made while it is open', () => {
  const panelMounts = vi.fn();
  const Panel = () => {
    useEffect(panelMounts, []);
    return <output aria-label="panel" />;
  };
  vi.mocked(UnifiedChatPanelConnector).mockImplementation(Panel);
  Object.assign(messaging, { isOpen: true, openRequestCount: 1 });
  const { rerender } = render(<UnifiedChatLauncher />);
  rerender(<UnifiedChatLauncher />);
  expect(panelMounts).toHaveBeenCalledTimes(1);

  Object.assign(messaging, { openRequestCount: 2 });
  rerender(<UnifiedChatLauncher />);
  expect(panelMounts).toHaveBeenCalledTimes(2);
});
