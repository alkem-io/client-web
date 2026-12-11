import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NotificationItem } from './NotificationItem';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('NotificationItem — row actions button', () => {
  it('is hidden only where the device can hover, so it stays visible on a touch screen', () => {
    render(
      <NotificationItem
        notification={{ id: 'n1', title: 'A notice', timestamp: 'now', isUnread: true, avatarFallback: 'AN' }}
        onRead={() => {}}
        onArchive={() => {}}
      />
    );

    const actions = screen.getByRole('button', { name: 'notifications.actions.menu' });
    // jsdom evaluates no media queries, so the rule is checked by its class: an unconditional opacity-0 would hide
    // the button on a touch screen, where no hover ever reveals it.
    expect(actions).not.toHaveClass('opacity-0');
    expect(actions).toHaveClass(
      '[@media(hover:hover)]:opacity-0',
      'group-hover:opacity-100',
      'focus-visible:opacity-100'
    );
  });
});
