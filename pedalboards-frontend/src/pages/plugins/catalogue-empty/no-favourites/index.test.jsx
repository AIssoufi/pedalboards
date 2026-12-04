// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import NoFavourites from '.';

it('says how to keep a favourite', () => {
  render(<NoFavourites />);

  expect(screen.getByText('0 favourites')).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'No favourites yet' })).toBeDefined();
  expect(screen.getByText('Tap the heart on any pedal to keep it here, ready for your next board.')).toBeDefined();
});

it('shows all the plugins again', () => {
  const onQueryChange = vi.fn();
  render(<NoFavourites onQueryChange={onQueryChange} />);

  fireEvent.click(screen.getByRole('button', { name: 'Show all plugins' }));

  expect(onQueryChange).toHaveBeenCalledWith({ favouritesOnly: false });
});

it('keeps its button without a handler', () => {
  render(<NoFavourites />);

  fireEvent.click(screen.getByRole('button', { name: 'Show all plugins' }));

  expect(screen.getByRole('heading', { level: 2 })).toBeDefined();
});
