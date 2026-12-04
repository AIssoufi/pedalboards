// Dependencies
import { render } from '@testing-library/react';

// Components
import PluginCardPlaceholder from '.';

it('draws the shape of a card, hidden from screen readers', () => {
  const { container } = render(<PluginCardPlaceholder />);

  const placeholder = container.firstElementChild;
  expect(placeholder.getAttribute('aria-hidden')).toBe('true');
  expect(placeholder.querySelector('.plugin-card-placeholder-pedal')).not.toBeNull();
  expect(placeholder.querySelectorAll('.plugin-card-placeholder-line')).toHaveLength(4);
});

it('holds no text and nothing to focus', () => {
  const { container } = render(<PluginCardPlaceholder />);

  expect(container.textContent).toBe('');
  expect(container.querySelector('a, button, input, [tabindex]')).toBeNull();
});
