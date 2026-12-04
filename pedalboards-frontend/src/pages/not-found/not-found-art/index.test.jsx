// Dependencies
import { render } from '@testing-library/react';

// Components
import NotFoundArt from '.';

it('draws the pedal marked 404, hidden from screen readers', () => {
  const { container } = render(<NotFoundArt />);
  const art = container.firstElementChild;

  expect(art.getAttribute('aria-hidden')).toBe('true');
  expect(art.querySelector('.ghost-pedal').className).toContain('ghost-pedal-strong');
  expect(art.querySelector('.ghost-pedal-plate').textContent).toBe('404');
  expect(art.querySelector('.ghost-pedal-name').textContent).toBe('Not found');
  expect(art.querySelectorAll('.ghost-pedal-knob')).toHaveLength(2);
  expect(art.querySelector('.not-found-cable')).not.toBeNull();
});
