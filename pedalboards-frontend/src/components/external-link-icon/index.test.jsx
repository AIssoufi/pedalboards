// Dependencies
import { render } from '@testing-library/react';

// Components
import ExternalLinkIcon from '.';

it('draws an arrow that leaves a box, which screen readers skip', () => {
  const { container } = render(<ExternalLinkIcon />);
  const svg = container.querySelector('svg');

  expect(svg.getAttribute('aria-hidden')).toBe('true');
  expect(svg.getAttribute('focusable')).toBe('false');
  expect(svg.querySelector('path').getAttribute('d')).toMatch(/^M14 4h6v6/);
});
