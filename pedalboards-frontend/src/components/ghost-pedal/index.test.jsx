// Dependencies
import { render } from '@testing-library/react';

// Components
import GhostPedal from '.';

// Constants
import { DEFAULT_KNOB_COUNT, MAX_KNOB_COUNT } from './constants';

const countKnobs = container => container.querySelectorAll('.ghost-pedal-knob').length;

it('draws a pedal that screen readers skip', () => {
  const { container } = render(<GhostPedal label="API" name="Not found" />);
  const pedal = container.firstElementChild;

  expect(pedal.getAttribute('aria-hidden')).toBe('true');
  expect(pedal.querySelector('.ghost-pedal-plate').textContent).toBe('API');
  expect(pedal.querySelector('.ghost-pedal-name').textContent).toBe('Not found');
});

it('draws the knobs asked for', () => {
  const { container } = render(<GhostPedal knobCount={3} />);

  expect(countKnobs(container)).toBe(3);
});

it('draws no knob for zero', () => {
  const { container } = render(<GhostPedal knobCount={0} />);

  expect(countKnobs(container)).toBe(0);
});

it('caps the knobs at the most that fit', () => {
  const { container } = render(<GhostPedal knobCount={12} />);

  expect(countKnobs(container)).toBe(MAX_KNOB_COUNT);
});

it('draws the default knobs, an empty plate and no name without props', () => {
  const { container } = render(<GhostPedal />);

  expect(countKnobs(container)).toBe(DEFAULT_KNOB_COUNT);
  expect(container.querySelector('.ghost-pedal-plate').textContent).toBe('');
  expect(container.querySelector('.ghost-pedal-name').textContent).toBe('');
  expect(container.firstElementChild.className).toBe('ghost-pedal ghost-pedal-faint');
});

it('takes its tone and the class of its parent', () => {
  const { container } = render(<GhostPedal tone="strong" className="error-pedal" />);

  expect(container.firstElementChild.className).toBe('ghost-pedal ghost-pedal-strong error-pedal');
});
