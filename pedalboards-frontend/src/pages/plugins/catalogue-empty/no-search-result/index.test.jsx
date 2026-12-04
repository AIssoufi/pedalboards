// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import NoSearchResult from '.';

const FUZZ_SEARCH = { field: 'name', text: 'fuzz' };

it('names the text and its field', () => {
  render(<NoSearchResult search={FUZZ_SEARCH} />);

  expect(screen.getByText('0 results')).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'No plugin called “fuzz”' })).toBeDefined();
  expect(screen.getByText('Check the spelling, or look for it in another field.')).toBeDefined();
});

it('says when a filter narrows the search too', () => {
  render(<NoSearchResult search={FUZZ_SEARCH} hasFilter />);

  expect(screen.getByText(/Your filters are also narrowing the list\./)).toBeDefined();
});

it('searches the same text in another field', () => {
  const onQueryChange = vi.fn();
  render(<NoSearchResult search={FUZZ_SEARCH} onQueryChange={onQueryChange} />);

  expect(screen.queryByRole('button', { name: 'Search “fuzz” in name' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Search “fuzz” in category' }));

  expect(onQueryChange).toHaveBeenCalledWith({ search: { field: 'category', text: 'fuzz' } });
});

it('clears the search', () => {
  const onQueryChange = vi.fn();
  render(<NoSearchResult search={FUZZ_SEARCH} onQueryChange={onQueryChange} />);

  fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));

  expect(onQueryChange).toHaveBeenCalledWith({ search: null });
});

it('browses a suggested category instead of the search', () => {
  const onQueryChange = vi.fn();
  render(<NoSearchResult search={FUZZ_SEARCH} suggestedCategories={['Delay', 'Reverb']} onQueryChange={onQueryChange} />);

  expect(screen.getByText('Or browse')).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Reverb' }));

  expect(onQueryChange).toHaveBeenCalledWith({ search: null, category: 'Reverb' });
});

it.each([undefined, [], 'Delay'])('hides the line to browse without a category (%j)', (suggestedCategories) => {
  render(<NoSearchResult search={FUZZ_SEARCH} suggestedCategories={suggestedCategories} />);

  expect(screen.queryByText('Or browse')).toBeNull();
});

it('keeps its clear button, with no handler and no search', () => {
  render(<NoSearchResult />);

  expect(screen.queryByRole('button', { name: /^Search/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));

  expect(screen.getByRole('heading', { level: 2 })).toBeDefined();
});
