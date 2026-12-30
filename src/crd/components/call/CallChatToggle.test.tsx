import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { CallChatToggle } from './CallChatToggle';

const baseProps = { label: 'Show chat', newMessagesLabel: 'new messages', onToggle: vi.fn() };

describe('CallChatToggle', () => {
  test('exposes whether the chat is showing and reports a press', async () => {
    const onToggle = vi.fn();
    const { rerender } = render(<CallChatToggle {...baseProps} open={false} hasUnread={false} onToggle={onToggle} />);
    const button = screen.getByRole('button', { name: 'Show chat', expanded: false });
    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(<CallChatToggle {...baseProps} open={true} label="Hide chat" hasUnread={false} onToggle={onToggle} />);
    expect(screen.getByRole('button', { name: 'Hide chat', expanded: true })).toBe(button);
  });

  test('unread messages show as a dot and in the name, only while the chat is hidden', () => {
    const { rerender } = render(<CallChatToggle {...baseProps} open={false} hasUnread={true} />);
    expect(screen.getByRole('button', { name: 'Show chat, new messages' })).toBeInTheDocument();
    expect(screen.getByTestId('call-chat-unread-dot')).toBeInTheDocument();

    rerender(<CallChatToggle {...baseProps} open={true} label="Hide chat" hasUnread={true} />);
    expect(screen.getByRole('button', { name: 'Hide chat' })).toBeInTheDocument();
    expect(screen.queryByTestId('call-chat-unread-dot')).not.toBeInTheDocument();
  });
});
