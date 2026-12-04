// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import FavouritesSwitch from '.';

const getSwitch = () => screen.getByRole('switch', { name: 'Favourites only' });

it('shows a switch named "Favourites only", off by default', () => {
  render(<FavouritesSwitch />);

  expect(getSwitch().checked).toBe(false);
});

it('shows the switch on', () => {
  render(<FavouritesSwitch isOn />);

  expect(getSwitch().checked).toBe(true);
});

it.each([
  [false, true],
  [true, false]
])('calls back with the new state when it is %j', (isOn, expected) => {
  const onChange = vi.fn();
  render(<FavouritesSwitch isOn={isOn} onChange={onChange} />);

  fireEvent.click(getSwitch());

  expect(onChange).toHaveBeenCalledWith(expected);
});

it.each(['true', 1, null])('reads %j as off', (isOn) => {
  render(<FavouritesSwitch isOn={isOn} />);

  expect(getSwitch().checked).toBe(false);
});

it('can be turned without a callback', () => {
  render(<FavouritesSwitch />);

  expect(() => fireEvent.click(getSwitch())).not.toThrow();
});
