// Dependencies
import { render } from '@testing-library/react';

// Components
import HeartIcon from '.';

it('draws a heart that screen readers skip', () => {
  const { container } = render(<HeartIcon className="favourite-heart" />);
  const svg = container.querySelector('svg');

  expect(svg.getAttribute('aria-hidden')).toBe('true');
  expect(svg.getAttribute('focusable')).toBe('false');
  expect(svg.getAttribute('class')).toBe('favourite-heart');
  expect(svg.querySelector('path').getAttribute('d')).toMatch(/^M12 21/);
});

it('renders without props', () => {
  const { container } = render(<HeartIcon />);

  expect(container.querySelector('svg').hasAttribute('class')).toBe(false);
});
