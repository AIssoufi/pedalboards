// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import FavouriteButton from '.';

it('names the button after the plugin, not pressed by default', () => {
  render(<FavouriteButton title="abGate" />);

  expect(screen.getByRole('button', { name: 'Favourite abGate', pressed: false })).toBeDefined();
});

it('is pressed for a favourite, with the same name', () => {
  render(<FavouriteButton title="abGate" isFavourite />);

  expect(screen.getByRole('button', { name: 'Favourite abGate', pressed: true })).toBeDefined();
});

it('calls back on a click', () => {
  const onToggle = vi.fn();
  render(<FavouriteButton title="abGate" onToggle={onToggle} />);

  fireEvent.click(screen.getByRole('button'));

  expect(onToggle).toHaveBeenCalledTimes(1);
});

it.each(['true', 1, null])('reads %j as not a favourite', (isFavourite) => {
  render(<FavouriteButton title="abGate" isFavourite={isFavourite} />);

  expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('false');
});

it('renders and takes a click without props', () => {
  render(<FavouriteButton />);

  expect(screen.getByRole('button', { name: 'Favourite' })).toBeDefined();
  expect(() => fireEvent.click(screen.getByRole('button'))).not.toThrow();
});
