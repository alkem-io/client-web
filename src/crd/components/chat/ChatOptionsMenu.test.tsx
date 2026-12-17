import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ChatOptionsMenu } from './ChatOptionsMenu';

const renderMenu = ({ group = true, pinned = false, muted = false, mutePending = false } = {}) => {
  const onTogglePin = vi.fn();
  const onToggleMute = vi.fn();
  const onOpenSettings = vi.fn();
  const onLeave = vi.fn();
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
      {...(group && { settingsLabel: 'Group settings', onOpenSettings, leaveLabel: 'Leave group', onLeave })}
    />
  );
  return { onTogglePin, onToggleMute, onOpenSettings, onLeave, user: userEvent.setup({ pointerEventsCheck: 0 }) };
};

describe('ChatOptionsMenu', () => {
  test('the trigger is a button named by its label and announces a menu', () => {
    renderMenu();
    const trigger = screen.getByRole('button', { name: 'Chat options' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
  });

  test('opening it from the keyboard offers pin, mute, the chat settings and leaving', async () => {
    const { user, onOpenSettings } = renderMenu();
    const trigger = screen.getByRole('button', { name: 'Chat options' });
    act(() => trigger.focus());
    await user.keyboard('{Enter}');

    const items = screen.getAllByRole('menuitem').map(item => item.textContent);
    expect(items).toEqual(['Pin', 'Mute', 'Group settings', 'Leave group']);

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

  test('a 1:1 chat menu offers only pin and mute', async () => {
    const { user } = renderMenu({ group: false });
    await user.click(screen.getByRole('button', { name: 'Chat options' }));
    expect(screen.getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Pin', 'Mute']);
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
