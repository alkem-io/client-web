import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AlkemioLogo } from './AlkemioLogo';

it('the default logo keeps the square', () => {
  const { container } = render(<AlkemioLogo />);
  const paths = container.querySelectorAll('path');
  expect(paths).toHaveLength(4);
  expect(paths[0]).toHaveAttribute('fill', '#09BCD4');
  expect(container.querySelector('svg')).not.toHaveClass('scale-115');
});
