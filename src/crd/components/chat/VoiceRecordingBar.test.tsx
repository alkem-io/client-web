import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { VoiceRecordingBar } from './VoiceRecordingBar';

vi.mock('react-i18next', () => ({
  useTranslation: (ns: string) => ({ t: (key: string) => `${ns}:${key}` }),
}));

afterEach(() => {
  vi.useRealTimers();
});

test('shows elapsed time with cancel and send', () => {
  vi.useFakeTimers();
  const onCancel = vi.fn();
  const onSend = vi.fn();
  render(<VoiceRecordingBar startedAt={Date.now() - 65_000} onCancel={onCancel} onSend={onSend} />);

  expect(screen.getByRole('region', { name: 'crd-chat:voice.recording' })).toHaveTextContent('1:05');
  act(() => {
    vi.advanceTimersByTime(2000);
  });
  expect(screen.getByText('1:07')).toBeInTheDocument();

  const send = screen.getByRole('button', { name: 'crd-chat:voice.send' });
  expect(send).toHaveFocus();
  fireEvent.click(send);
  expect(onSend).toHaveBeenCalledTimes(1);
  expect(onCancel).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'crd-chat:voice.cancel' }));
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onSend).toHaveBeenCalledTimes(1);
});
