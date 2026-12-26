import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { TooltipProvider } from '@/crd/primitives/tooltip';
import { CallControls } from './CallControls';

describe('CallControls', () => {
  test('renders one start-call button named by its label and calls its callback', async () => {
    const onStart = vi.fn();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(
      <TooltipProvider>
        <CallControls label="Start call" onStart={onStart} />
      </TooltipProvider>
    );

    expect(screen.getAllByRole('button')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Start call' }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  test('shows the audio-and-video call icon, not a plain phone', () => {
    render(
      <TooltipProvider>
        <CallControls label="Start call" onStart={vi.fn()} />
      </TooltipProvider>
    );

    const icon = screen.getByRole('button', { name: 'Start call' }).querySelector('svg');
    expect(icon).not.toHaveClass('lucide-phone');
    // The camera body, which a plain phone does not have.
    expect(icon?.querySelector('rect')).toBeInTheDocument();
  });
});
