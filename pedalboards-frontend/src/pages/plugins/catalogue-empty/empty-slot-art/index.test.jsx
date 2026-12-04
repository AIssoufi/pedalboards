// Dependencies
import { render } from '@testing-library/react';

// Components
import EmptySlotArt from '.';

// Constants
import { LEFT_PEDAL_KNOB_COUNT, RIGHT_PEDAL_KNOB_COUNT } from './constants';

it('draws two ghost pedals around the slot and its icon', () => {
  const { container } = render(<EmptySlotArt iconPaths={['M4 5h16', 'm20 20-3.5-3.5']} />);
  const pedals = container.querySelectorAll('.ghost-pedal');

  expect(pedals).toHaveLength(2);
  expect(pedals[0].querySelectorAll('.ghost-pedal-knob')).toHaveLength(LEFT_PEDAL_KNOB_COUNT);
  expect(pedals[1].querySelectorAll('.ghost-pedal-knob')).toHaveLength(RIGHT_PEDAL_KNOB_COUNT);
  expect([...container.querySelectorAll('.empty-slot-icon path')].map(path => path.getAttribute('d')))
    .toEqual(['M4 5h16', 'm20 20-3.5-3.5']);
});

it.each([undefined, null, 'M4 5h16'])('draws an empty slot for the icon %j', (iconPaths) => {
  const { container } = render(<EmptySlotArt iconPaths={iconPaths} />);

  expect(container.querySelector('.empty-slot')).not.toBeNull();
  expect(container.querySelectorAll('.empty-slot-icon path')).toHaveLength(0);
});
