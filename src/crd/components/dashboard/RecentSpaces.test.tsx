import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import { RecentSpaces } from './RecentSpaces';

const space = { id: 'a', name: 'Space a', href: '/space/a', isPrivate: false, isHomeSpace: true };

describe('RecentSpaces', () => {
  // Without a click handler a card is a plain link: the browser loads a new document and the whole app starts again.
  it('opens a space through the click handler and keeps the real link', () => {
    const onSpaceClick = vi.fn();
    render(<RecentSpaces spaces={[space]} hasHomeSpace={true} onSpaceClick={onSpaceClick} />);
    const link = screen.getByRole('link', { name: /Space a/ });
    expect(link).toHaveAttribute('href', '/space/a');

    // fireEvent returns false when the handler prevented the browser's own navigation.
    expect(fireEvent.click(link)).toBe(false);
    expect(onSpaceClick).toHaveBeenCalledExactlyOnceWith('/space/a');
  });

  it('does not open the space when the home-space pin on the card is pressed', () => {
    const onSpaceClick = vi.fn();
    const onPinClick = vi.fn();
    render(<RecentSpaces spaces={[space]} hasHomeSpace={true} onSpaceClick={onSpaceClick} onPinClick={onPinClick} />);

    fireEvent.click(screen.getByRole('button', { name: 'recentSpaces.homeSpaceSettings' }));
    expect(onPinClick).toHaveBeenCalledOnce();
    expect(onSpaceClick).not.toHaveBeenCalled();
  });
});
