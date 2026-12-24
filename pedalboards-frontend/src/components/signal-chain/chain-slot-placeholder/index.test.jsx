// Dependencies
import { render } from '@testing-library/react';

// Components
import ChainSlotPlaceholder from '.';

/**
 * Renders the place in a list, as the chain does.
 *
 * @param {Object} [props] - Props of the place.
 * @returns {HTMLLIElement} The place.
 */
const renderPlace = (props = {}) => {
  const { container } = render(<ol><ChainSlotPlaceholder {...props} /></ol>);
  return container.querySelector('li');
};

it('draws the shape of a slot with its three buttons, hidden from screen readers', () => {
  const place = renderPlace();

  expect(place.getAttribute('aria-hidden')).toBe('true');
  expect(place.querySelector('.chain-slot-placeholder-picture')).not.toBeNull();
  expect(place.querySelectorAll('.chain-slot-placeholder-action')).toHaveLength(3);
});

it('has no button in a shared chain, whose slots have none', () => {
  expect(renderPlace({ isReadOnly: true }).querySelector('.chain-slot-placeholder-actions')).toBeNull();
});

it('holds no text and nothing to focus', () => {
  const place = renderPlace();

  expect(place.textContent).toBe('');
  expect(place.querySelector('a, button, input, [tabindex]')).toBeNull();
});
