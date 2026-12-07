import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ResponseResultCard } from './ResponseResultCard';

test('renders response Markdown without adding links inside the clickable result', () => {
  render(
    <ResponseResultCard
      response={{
        id: 'response',
        title: 'Response',
        snippet: `${'x'.repeat(200)} **Important** [details](/details)`,
        type: 'post',
        author: { name: 'Author' },
        date: '',
        parentPostTitle: 'Callout',
        spaceName: 'Space',
        href: '/response',
      }}
      onClick={() => {}}
    />
  );
  const card = within(screen.getByRole('button', { name: 'Response' }));
  expect(card.getByText('Important').tagName).toBe('STRONG');
  expect(card.getByText('details')).toBeInTheDocument();
  expect(card.queryByRole('link')).toBeNull();
});
