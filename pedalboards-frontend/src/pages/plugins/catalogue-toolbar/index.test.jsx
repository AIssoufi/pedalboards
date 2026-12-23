// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import CatalogueToolbar from '.';

const getSortTrigger = () => screen.getByRole('button', { name: /^Sort by/ });
const getCountLine = container => container.querySelector('.catalogue-count');

it('shows the count of the library with the page', () => {
  const { container } = render(<CatalogueToolbar pluginCount={50} page={1} pageCount={5} />);

  expect(getCountLine(container).textContent).toBe('50 plugins in the library, page 1 of 5');
  expect(getCountLine(container).querySelector('strong').textContent).toBe('50');
});

it('reads the count of a search or a filter as results', () => {
  const { container } = render(<CatalogueToolbar pluginCount={3} page={1} pageCount={1} isNarrowed />);

  expect(getCountLine(container).textContent).toBe('3 results');
});

it('keeps the place of the count line while the count is not shown', () => {
  const { container } = render(<CatalogueToolbar pluginCount={50} pageCount={5} isCountShown={false} />);

  expect(getCountLine(container)).not.toBeNull();
  expect(getCountLine(container).textContent).toBe('');
});

it('shows a note under the count line, even while the count is not shown', () => {
  const { container } = render(<CatalogueToolbar pluginCount={3} isCountShown={false} note="Some are left out." />);

  expect(getCountLine(container).textContent).toBe('');
  expect(getCountLine(container).nextElementSibling).toBe(screen.getByText('Some are left out.'));
});

it.each([undefined, null, ''])('leaves nothing under the count line for the note %j', (note) => {
  const { container } = render(<CatalogueToolbar pluginCount={3} note={note} />);

  expect(getCountLine(container).nextElementSibling).toBeNull();
});

it('names the trigger of the sorts by its visible label and the sort shown', () => {
  render(<CatalogueToolbar order="brand" />);

  expect(screen.getByText('Sort by')).toBeDefined();
  expect(getSortTrigger().textContent).toBe('Brand');
  expect(getSortTrigger().getAttribute('aria-haspopup')).toBe('listbox');
});

it('shows the sort by name without one', () => {
  render(<CatalogueToolbar />);

  expect(getSortTrigger().textContent).toBe('Name, A to Z');
});

it('lists the sorts with what they group, and calls back with the sort picked', () => {
  const onOrderChange = vi.fn();
  render(<CatalogueToolbar onOrderChange={onOrderChange} />);

  fireEvent.click(getSortTrigger());
  expect(screen.getByRole('listbox', { name: 'Sort by' })).toBeDefined();
  const optionTexts = screen.getAllByRole('option').map(option => option.textContent);
  fireEvent.click(screen.getByRole('option', { name: /^Category/ }));

  expect(optionTexts).toEqual([
    'Name, A to ZAlphabetical',
    'Name, Z to AReverse alphabetical',
    'BrandGrouped by maker',
    'CategoryGrouped by effect type'
  ]);
  expect(onOrderChange).toHaveBeenCalledWith('category');
});

it('shows the controls it is given before the sort', () => {
  render(<CatalogueToolbar><button type="button">Filters</button></CatalogueToolbar>);

  const buttons = screen.getAllByRole('button').map(button => button.textContent);
  expect(buttons).toEqual(['Filters', 'Name, A to Z']);
});

it('renders without props', () => {
  const { container } = render(<CatalogueToolbar />);

  expect(getCountLine(container).textContent).toBe('0 plugins in the library');
});
