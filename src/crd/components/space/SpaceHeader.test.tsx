import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SpaceHeader } from './SpaceHeader';
import { SubspaceHeader } from './SubspaceHeader';

const headers = [
  { name: 'SpaceHeader', Header: SpaceHeader },
  { name: 'SubspaceHeader', Header: SubspaceHeader },
];

// jsdom has no layout, so the height floor is pinned through its class: the
// banner area must reserve the same 4rem the block is pulled up by, or a banner
// shorter than the sticky header leaves the title under the floating bars.
describe.each(headers)('$name under the overlay header', ({ Header }) => {
  it('keeps the banner area at least as tall as the sticky header it slides under', () => {
    render(
      <Header
        title="Short banner"
        bannerUrl="https://example.org/banner.png"
        color="#0b6e99"
        actions={{}}
        overlayHeader={true}
      />
    );

    const title = screen.getByRole('heading', { level: 1 });
    const titleRow = title.closest('.py-3');
    const bannerArea = screen.getByRole('img').closest('.min-h-16');

    expect(bannerArea).not.toBeNull();
    expect(bannerArea?.parentElement).toHaveClass('-mt-16');
    expect(bannerArea?.nextElementSibling).toBe(titleRow);
    expect(bannerArea).not.toContainElement(title);
    // The uploaded image is never stretched or cropped to reach the floor.
    expect(screen.getByRole('img')).not.toHaveClass('min-h-16');
  });

  it('grows the gradient fallback to the same floor', () => {
    render(<Header title="No banner" color="#0b6e99" actions={{}} overlayHeader={true} />);

    expect(screen.getByRole('img')).toHaveClass('min-h-16');
  });

  it('reserves nothing when the header is not overlaid', () => {
    const { container } = render(<Header title="No overlay" color="#0b6e99" actions={{}} />);

    expect(container.querySelector('.min-h-16')).toBeNull();
    expect(container.querySelector('.-mt-16')).toBeNull();
  });
});
