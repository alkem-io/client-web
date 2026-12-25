import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { CallChatPanel } from './CallChatPanel';

const baseProps = { open: true, label: 'Chat', backToCallLabel: 'Back to call' };

type Rgb = [number, number, number];

const THEME = readFileSync(resolve(process.cwd(), 'src/crd/styles/theme.css'), 'utf8');

/** The color of a theme token, in the block of theme.css that opens with `selector`. */
const token = (selector: string, name: string): Rgb => {
  const block = THEME.slice(THEME.indexOf(`${selector} {`));
  const [, r, g, b] = block.match(new RegExp(`--${name}: rgba\\((\\d+), (\\d+), (\\d+)`)) ?? [];
  return [Number(r), Number(g), Number(b)];
};

const luminance = (color: Rgb) => {
  const [r, g, b] = color.map(value => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: Rgb, b: Rgb) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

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

  test.each([':root', '.dark'])('the text of the bar is readable on it, also under the pointer (%s)', theme => {
    render(
      <CallChatPanel {...baseProps} onBackToCall={vi.fn()}>
        <p>thread</p>
      </CallChatPanel>
    );
    const { className } = screen.getByRole('button', { name: 'Back to call' });
    const text = token(theme, className.match(/(?<!\S)text-((?!caption)\S+)/)?.[1] ?? '');
    const panel = token(theme, 'background');
    const fills = [...className.matchAll(/(?<!\S)(?:hover:)?bg-([a-z-]+)(?:\/(\d+))?/g)];
    expect(fills).toHaveLength(2);
    for (const [, name, opacity = '100'] of fills) {
      const alpha = Number(opacity) / 100;
      const fill = token(theme, name).map((value, i) => value * alpha + panel[i] * (1 - alpha)) as Rgb;
      expect(contrast(text, fill)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('the bar leaves the time out while the start of the call is unknown', () => {
    render(
      <CallChatPanel {...baseProps} onBackToCall={vi.fn()}>
        <p>thread</p>
      </CallChatPanel>
    );
    expect(screen.getByRole('button', { name: 'Back to call' })).toHaveTextContent(/^Back to call$/);
  });

  test('a start that turns up later is measured from the present', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 23, 12, 0, 0) });
    const ui = (startedAt?: number) => (
      <CallChatPanel {...baseProps} onBackToCall={vi.fn()} startedAt={startedAt}>
        <p>thread</p>
      </CallChatPanel>
    );
    const { rerender } = render(ui());
    act(() => {
      vi.advanceTimersByTime(5 * 60_000);
    });
    rerender(ui(new Date(2026, 11, 23, 12, 1, 0).getTime()));
    expect(screen.getByRole('button', { name: /Back to call/ })).toHaveTextContent('04:00');
  });

  test('takes focus each time it is shown, and hidden keeps its content but stops a playing video', () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const ui = (open: boolean) => (
      <CallChatPanel {...baseProps} open={open} onBackToCall={vi.fn()}>
        <video muted={true} data-testid="video" />
      </CallChatPanel>
    );
    const { rerender } = render(ui(true));
    const panel = screen.getByTestId('call-chat-panel');
    const video = screen.getByTestId('video');
    expect(panel).toHaveFocus();
    expect(panel).not.toHaveClass('invisible');
    expect(pause).not.toHaveBeenCalled();

    panel.blur();
    rerender(ui(false));
    expect(panel).toHaveClass('invisible');
    expect(screen.getByTestId('video')).toBe(video);
    expect(pause).toHaveBeenCalledTimes(1);

    rerender(ui(true));
    expect(panel).toHaveFocus();
    pause.mockRestore();
  });
});
