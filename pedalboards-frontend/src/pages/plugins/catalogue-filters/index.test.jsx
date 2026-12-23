// Dependencies
import {
  fireEvent, render, screen, within
} from '@testing-library/react';

// Components
import CatalogueFilters from '.';

const CATEGORIES = [{ name: 'Delay', count: 4 }];
const BRANDS = [{ name: 'MDA', count: 12 }];
const ERROR_TEXT = 'Could not load the filters, try again later.';

const getChipTexts = group => within(screen.getByRole('group', { name: group }))
  .getAllByRole('button')
  .map(chip => chip.textContent);

it('shows the chips of the systems and of the categories, then the checkboxes of the brands', () => {
  render(
    <CatalogueFilters
      categories={CATEGORIES}
      brands={BRANDS}
      selectedSystem="windows"
      selectedCategory="Delay"
      selectedBrands={['MDA']}
    />
  );

  const headings = screen.getAllByRole('heading', { level: 2 }).map(heading => heading.textContent);
  expect(headings).toEqual(['System', 'Category', 'Brand']);
  expect(screen.getByRole('button', { name: 'Windows', pressed: true })).toBeDefined();
  expect(screen.getByRole('button', { name: 'Delay', pressed: true })).toBeDefined();
  expect(screen.getByRole('checkbox', { name: 'MDA', checked: true })).toBeDefined();
  expect(screen.queryByText(ERROR_TEXT)).toBeNull();
});

it('calls back with the system, the category and the brands picked', () => {
  const onSystemChange = vi.fn();
  const onCategoryChange = vi.fn();
  const onBrandsChange = vi.fn();
  render(
    <CatalogueFilters
      categories={CATEGORIES}
      brands={BRANDS}
      onSystemChange={onSystemChange}
      onCategoryChange={onCategoryChange}
      onBrandsChange={onBrandsChange}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Linux' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delay' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'MDA' }));

  expect(onSystemChange.mock.calls).toEqual([['linux']]);
  expect(onCategoryChange).toHaveBeenCalledWith('Delay');
  expect(onBrandsChange).toHaveBeenCalledWith(['MDA']);
});

it('says so under "Category" when the filters fail to load, keeping the systems and "All"', () => {
  const { container } = render(<CatalogueFilters hasFailed />);

  const [systems, categories, error] = container.querySelector('.catalogue-filters').children;
  expect(systems.contains(screen.getByRole('group', { name: 'System' }))).toBe(true);
  expect(categories.contains(screen.getByRole('group', { name: 'Category' }))).toBe(true);
  expect(error).toBe(screen.getByText(ERROR_TEXT));
  expect(getChipTexts('System')).toEqual(['All', 'Linux', 'Windows', 'macOS']);
  expect(getChipTexts('Category')).toEqual(['All']);
  expect(screen.queryByRole('checkbox')).toBeNull();
});

it('gives its headings the level it is given', () => {
  render(<CatalogueFilters brands={BRANDS} headingLevel={3} />);

  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
});

it('renders every system, and "All" alone for the categories, without props', () => {
  render(<CatalogueFilters />);

  expect(getChipTexts('System')).toEqual(['All', 'Linux', 'Windows', 'macOS']);
  expect(getChipTexts('Category')).toEqual(['All']);
});

it('ends on the "Favourites only" switch, which calls back with its new state', () => {
  const onFavouritesOnlyChange = vi.fn();
  const { container } = render(<CatalogueFilters brands={BRANDS} isFavouritesOnly onFavouritesOnlyChange={onFavouritesOnlyChange} />);

  const favouritesSwitch = screen.getByRole('switch', { name: 'Favourites only' });
  fireEvent.click(favouritesSwitch);

  expect(container.querySelector('.catalogue-filters').lastElementChild.contains(favouritesSwitch)).toBe(true);
  expect(favouritesSwitch.checked).toBe(true);
  expect(onFavouritesOnlyChange).toHaveBeenCalledWith(false);
});
