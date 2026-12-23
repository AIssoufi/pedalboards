// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import NoFilterResult from '.';

// Constants
import { CLEAR_ALL_CHANGES } from '../constants';

const FILTERS = [
  { key: 'category', label: 'Reverb', changes: { category: null } },
  { key: 'brand-Guitarix', label: 'Guitarix', changes: { brands: [] } }
];

it('says that no plugin matches the filters', () => {
  render(<NoFilterResult filters={FILTERS} />);

  expect(screen.getByText('0 results')).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'Nothing matches these filters' })).toBeDefined();
  expect(screen.getByText('No plugin ticks every box. Remove a filter to widen the search.')).toBeDefined();
});

it('removes one filter with the cross of its chip', () => {
  const onQueryChange = vi.fn();
  render(<NoFilterResult filters={FILTERS} onQueryChange={onQueryChange} />);

  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Remove filter Guitarix' }));

  expect(onQueryChange).toHaveBeenCalledWith({ brands: [] });
});

it('clears the search and every filter', () => {
  const onQueryChange = vi.fn();
  render(<NoFilterResult filters={FILTERS} onQueryChange={onQueryChange} />);

  fireEvent.click(screen.getByRole('button', { name: 'Clear all filters' }));

  expect(onQueryChange).toHaveBeenCalledWith(CLEAR_ALL_CHANGES);
  expect(CLEAR_ALL_CHANGES).toEqual({
    search: null, system: null, category: null, brands: [], favouritesOnly: false
  });
});

it.each([undefined, [], 'Reverb'])('shows no chip for the filters %j', (filters) => {
  render(<NoFilterResult filters={filters} />);

  expect(screen.queryByRole('list')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Clear all filters' }));
});
