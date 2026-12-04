// Dependencies
import { render } from '@testing-library/react';

// Components
import Arrow from '.';

// Constants
import { NEXT_ARROW_PATH } from '../constants';

it('draws the arrow of its path, hidden from screen readers', () => {
  const { container } = render(<Arrow path={NEXT_ARROW_PATH} />);

  const svg = container.querySelector('svg');
  expect(svg.getAttribute('aria-hidden')).toBe('true');
  expect(svg.getAttribute('focusable')).toBe('false');
  expect(svg.querySelector('path').getAttribute('d')).toBe(NEXT_ARROW_PATH);
});

it.each([undefined, '', 3, null])('renders nothing for the path %j', (path) => {
  const { container } = render(<Arrow path={path} />);

  expect(container.innerHTML).toBe('');
});
