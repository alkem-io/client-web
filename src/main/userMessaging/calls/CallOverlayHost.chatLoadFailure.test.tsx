import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { CallOverlayHost } from './CallOverlayHost';
import { closeCall, getCallOverlay, openCall } from './callOverlayStore';

const client = { getRoom: () => null, getUserId: () => '@me:hs.example', getDeviceId: () => 'DEV1' };

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => client }));
vi.mock('./useRoomCallSession', () => ({ useRoomCallSession: () => ({ isJoinedHere: true }) }));
vi.mock('./callConfig', () => ({ getCallConfig: () => ({}) }));
vi.mock('./CallWidgetFrame', () => ({ default: () => <p>call ui</p> }));
vi.mock('@/main/crdPages/unifiedChat/CallChat', () => {
  throw new Error('chunk gone');
});

afterEach(() => {
  act(() => closeCall(getCallOverlay()?.widgetId ?? ''));
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('a chat that fails to load says so in its own place, and leaves the call alone', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('reportError', vi.fn());
  render(<CallOverlayHost />);
  act(() => openCall({ conversationId: 'conversation-1', matrixRoomId: '!room:hs.example', intent: 'start_call' }));
  await screen.findByText('call ui');

  await userEvent.setup({ pointerEventsCheck: 0 }).click(screen.getByRole('button', { name: 'launcher.open' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('call.chat.loadFailed');
  expect(screen.getByTestId('call-chat-panel')).toContainElement(screen.getByRole('alert'));
  expect(screen.getByText('call ui')).toBeInTheDocument();
});
