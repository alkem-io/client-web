import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ChatOptionsMenu } from './ChatOptionsMenu';

const renderMenu = ({ group = true, pinned = false, muted = false, mutePending = false } = {}) => {
  const onTogglePin = vi.fn();
  const onToggleMute = vi.fn();
  const onOpenSettings = vi.fn();
  const onLeave = vi.fn();
  const onEditStatus = vi.fn();
  const onOpenNotificationSettings = vi.fn();
  render(
    <ChatOptionsMenu
      label="Chat options"
      pinned={pinned}
      pinLabel={pinned ? 'Unpin' : 'Pin'}
      onTogglePin={onTogglePin}
      muted={muted}
      mutePending={mutePending}
      muteLabel={muted ? 'Unmute' : 'Mute'}
      onToggleMute={onToggleMute}
      statusLabel="Set status"
      onEditStatus={onEditStatus}
      notificationSettingsLabel="Notification settings"
      onOpenNotificationSettings={onOpenNotificationSettings}
      {...(group && { settingsLabel: 'Group settings', onOpenSettings, leaveLabel: 'Leave group', onLeave })}
    />
  );
  return {
    onTogglePin,
    onToggleMute,
    onOpenSettings,
    onLeave,
    onEditStatus,
    onOpenNotificationSettings,
    user: userEvent.setup({ pointerEventsCheck: 0 }),
  };
};

describe('ChatOptionsMenu', () => {
  test('the trigger is a button named by its label and announces a menu', () => {
    renderMenu();
    const trigger = screen.getByRole('button', { name: 'Chat options' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
  });

  test('opening it from the keyboard offers pin, mute, the group settings, the general chat settings and leaving', async () => {
    const { user, onOpenSettings } = renderMenu();
    const trigger = screen.getByRole('button', { name: 'Chat options' });
    act(() => trigger.focus());
    await user.keyboard('{Enter}');

    const items = screen.getAllByRole('menuitem').map(item => item.textContent);
    expect(items).toEqual(['Pin', 'Mute', 'Group settings', 'Set status', 'Notification settings', 'Leave group']);

    await user.click(screen.getByRole('menuitem', { name: 'Group settings' }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  test('choosing leave calls onLeave (the consumer confirms before leaving)', async () => {
    const { user, onLeave, onOpenSettings } = renderMenu();
    await user.click(screen.getByRole('button', { name: 'Chat options' }));
    await user.click(screen.getByRole('menuitem', { name: 'Leave group' }));
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onOpenSettings).not.toHaveBeenCalled();
  });

  test('a 1:1 chat menu offers pin, mute and the general chat settings, and nothing of a group', async () => {
    const { user } = renderMenu({ group: false });
    await user.click(screen.getByRole('button', { name: 'Chat options' }));
    expect(screen.getAllByRole('menuitem').map(item => item.textContent)).toEqual([
      'Pin',
      'Mute',
      'Set status',
      'Notification settings',
    ]);
  });

  test('choosing the status or the notification settings calls only that handler', async () => {
    const { user, onOpenSettings, onEditStatus, onOpenNotificationSettings } = renderMenu();
    await user.click(screen.getByRole('button', { name: 'Chat options' }));
    await user.click(screen.getByRole('menuitem', { name: 'Set status' }));
    expect(onEditStatus).toHaveBeenCalledTimes(1);
    expect(onOpenNotificationSettings).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Chat options' }));
    await user.click(screen.getByRole('menuitem', { name: 'Notification settings' }));
    expect(onOpenNotificationSettings).toHaveBeenCalledTimes(1);
    expect(onEditStatus).toHaveBeenCalledTimes(1);
    expect(onOpenSettings).not.toHaveBeenCalled();
  });

  test('choosing pin or mute calls its toggle; a pinned, muted chat offers Unpin and Unmute', async () => {
    const { user, onTogglePin, onToggleMute } = renderMenu({ group: false, pinned: true, muted: true });
    await user.click(screen.getByRole('button', { name: 'Chat options' }));
    await user.click(screen.getByRole('menuitem', { name: 'Unpin' }));
    expect(onTogglePin).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Chat options' }));
    await user.click(screen.getByRole('menuitem', { name: 'Unmute' }));
    expect(onToggleMute).toHaveBeenCalledTimes(1);
    expect(onTogglePin).toHaveBeenCalledTimes(1);
  });

  test('the header mute action is unavailable during its write', async () => {
    const { user, onToggleMute } = renderMenu({ muted: true, mutePending: true });
    await user.click(screen.getByRole('button', { name: 'Chat options' }));
    const unmute = screen.getByRole('menuitem', { name: 'Unmute' });
    expect(unmute).toHaveAttribute('aria-disabled', 'true');
    await user.click(unmute);
    expect(onToggleMute).not.toHaveBeenCalled();
  });
});
