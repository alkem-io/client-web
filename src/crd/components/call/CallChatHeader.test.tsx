import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { CallChatHeader } from './CallChatHeader';

test('names the conversation in a heading, beside its avatar', () => {
  render(<CallChatHeader avatar={<span data-testid="avatar" />} title="Workshop Planning" />);
  expect(screen.getByRole('heading', { name: 'Workshop Planning' })).toBeInTheDocument();
  expect(screen.getByTestId('avatar')).toBeInTheDocument();
});
