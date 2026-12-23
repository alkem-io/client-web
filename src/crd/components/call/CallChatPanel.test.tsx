import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { CallChatPanel } from './CallChatPanel';

const baseProps = { label: 'Chat', backToCallLabel: 'Back to call' };

describe('CallChatPanel', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('the bar leads back to the call and shows its running time', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 23, 12, 4, 12) });
    const onBackToCall = vi.fn();
    render(
      <CallChatPanel {...baseProps} onBackToCall={onBackToCall} startedAt={new Date(2026, 11, 23, 12, 0, 0).getTime()}>
        <p>thread</p>
      </CallChatPanel>
    );
    expect(screen.getByRole('region', { name: 'Chat' })).toHaveTextContent('thread');
    const back = screen.getByRole('button', { name: /Back to call/ });
    expect(back).toHaveTextContent('04:12');
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(back).toHaveTextContent('04:14');

    fireEvent.click(back);
    expect(onBackToCall).toHaveBeenCalledTimes(1);
  });

  test('the bar leaves the time out while the start of the call is unknown', () => {
    render(
      <CallChatPanel {...baseProps} onBackToCall={vi.fn()}>
        <p>thread</p>
      </CallChatPanel>
    );
    expect(screen.getByRole('button', { name: 'Back to call' })).toHaveTextContent(/^Back to call$/);
  });
});
