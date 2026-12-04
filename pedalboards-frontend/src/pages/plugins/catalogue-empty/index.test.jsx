// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import CatalogueEmpty from '.';

const CATEGORIES = [{ name: 'Delay', count: 4 }, { name: 'Gate', count: 1 }, { name: 'Reverb', count: 3 }];

it('shows the state of a search, with the categories of the library to browse', () => {
  render(<CatalogueEmpty query={{ search: { field: 'brand', text: 'Boss' }, favouritesOnly: true }} categories={CATEGORIES} />);

  expect(screen.getByRole('heading', { name: 'No plugin from a brand called “Boss”' })).toBeDefined();
  expect(screen.getByText(/Your filters are also narrowing the list\./)).toBeDefined();
  expect(screen.getAllByRole('button', { name: /^(Delay|Reverb|Gate)$/ }).map(button => button.textContent))
    .toEqual(['Delay', 'Reverb']);
});

it('shows the state of filters, with a chip for each', () => {
  const onQueryChange = vi.fn();
  render(<CatalogueEmpty query={{ category: 'Reverb', brands: ['Guitarix'] }} onQueryChange={onQueryChange} />);

  expect(screen.getByRole('heading', { name: 'Nothing matches these filters' })).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Remove filter Reverb' }));

  expect(onQueryChange).toHaveBeenCalledWith({ category: null });
});

it('shows the state of the favourites only', () => {
  render(<CatalogueEmpty query={{ favouritesOnly: true }} />);

  expect(screen.getByRole('heading', { name: 'No favourites yet' })).toBeDefined();
});

it.each([undefined, null, {}, { order: 'brand', page: 2 }])('renders nothing for the query %j', (query) => {
  const { container } = render(<CatalogueEmpty query={query} />);

  expect(container.innerHTML).toBe('');
});
