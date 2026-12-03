import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { ContactLeadsDialogConnector } from './ContactLeadsDialogConnector';

const { sendEvent, openConversation, notify, selectConversation, setOpen } = vi.hoisted(() => ({
  sendEvent: vi.fn(),
  openConversation: vi.fn(),
  notify: vi.fn(),
  selectConversation: vi.fn(),
  setOpen: vi.fn(),
}));

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => ({ sendEvent }) }));
vi.mock('@/main/crdPages/unifiedChat/useStartDirectChat', () => ({
  openNativeConversation: openConversation,
}));
vi.mock('@/main/userMessaging/matrix/matrixRooms', () => ({
  nativeMatrixId: (id: string) => `!${id}:test`,
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/main/userMessaging/UserMessagingContext', () => ({
  useUserMessagingContext: () => ({ setIsOpen: setOpen, setSelectedConversationId: selectConversation }),
}));

const recipients = [
  { id: 'lead-1', displayName: 'Lead One' },
  { id: 'lead-2', displayName: 'Lead Two' },
];

function send(list = recipients) {
  const close = vi.fn();
  render(<ContactLeadsDialogConnector open={true} onOpenChange={close} recipients={list} />);
  fireEvent.change(screen.getByLabelText('contactLeads.messageLabel'), { target: { value: 'Hello leads' } });
  fireEvent.click(screen.getByText('contactLeads.send'));
  return close;
}

describe('Contact the leads', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    openConversation.mockImplementation(async (_client, [id]) => `room-${id}`);
    sendEvent.mockResolvedValue({});
  });

  test('delivers an individual Matrix message to each lead and opens the conversation list', async () => {
    send();
    fireEvent.click(await screen.findByText('sendConfirmation.openChat'));

    expect(openConversation.mock.calls.map(([, ids]) => ids)).toEqual([['lead-1'], ['lead-2']]);
    expect(sendEvent.mock.calls).toEqual(
      recipients.map(({ id }) => [`!room-${id}:test`, 'm.room.message', { msgtype: 'm.text', body: 'Hello leads' }])
    );
    expect(selectConversation).toHaveBeenCalledWith(null);
    expect(setOpen).toHaveBeenCalledWith(true);
  });

  test('reports an unreached lead and focuses the one conversation that received the message', async () => {
    openConversation.mockResolvedValueOnce('room-lead-1').mockRejectedValueOnce(new Error('refused'));
    send();

    const confirmation = await screen.findByRole('dialog', { name: 'sendConfirmation.title' });
    expect(within(confirmation).getByText('Lead Two')).toBeInTheDocument();
    fireEvent.click(await screen.findByText('sendConfirmation.openChat'));
    expect(selectConversation).toHaveBeenCalledWith('room-lead-1');
    expect(sendEvent).toHaveBeenCalledTimes(1);
  });

  test('keeps the draft open when nobody can be reached', async () => {
    sendEvent.mockRejectedValue(new Error('network'));
    const close = send();

    await vi.waitFor(() => expect(notify).toHaveBeenCalledWith('contactLeads.errors.sendFailed', 'error'));
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByLabelText('contactLeads.messageLabel')).toHaveValue('Hello leads');
  });
});
