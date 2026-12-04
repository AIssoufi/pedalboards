// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import CatalogueFilters from '.';

const CATEGORIES = [{ name: 'Delay', count: 4 }];
const BRANDS = [{ name: 'MDA', count: 12 }];
const ERROR_TEXT = 'Could not load the filters, try again later.';

it('shows the chips of the categories, then the checkboxes of the brands', () => {
  render(<CatalogueFilters categories={CATEGORIES} brands={BRANDS} selectedCategory="Delay" selectedBrands={['MDA']} />);

  const headings = screen.getAllByRole('heading', { level: 2 }).map(heading => heading.textContent);
  expect(headings).toEqual(['Category', 'Brand']);
  expect(screen.getByRole('button', { name: 'Delay', pressed: true })).toBeDefined();
  expect(screen.getByRole('checkbox', { name: 'MDA', checked: true })).toBeDefined();
  expect(screen.queryByText(ERROR_TEXT)).toBeNull();
});

it('calls back with the category and the brands picked', () => {
  const onCategoryChange = vi.fn();
  const onBrandsChange = vi.fn();
  render(
    <CatalogueFilters
      categories={CATEGORIES}
      brands={BRANDS}
      onCategoryChange={onCategoryChange}
      onBrandsChange={onBrandsChange}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Delay' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'MDA' }));

  expect(onCategoryChange).toHaveBeenCalledWith('Delay');
  expect(onBrandsChange).toHaveBeenCalledWith(['MDA']);
});

it('says so when the filters fail to load, keeping "All"', () => {
  render(<CatalogueFilters hasFailed />);

  expect(screen.getByText(ERROR_TEXT)).toBeDefined();
  expect(screen.getByRole('button', { name: 'All', pressed: true })).toBeDefined();
  expect(screen.queryByRole('checkbox')).toBeNull();
});

it('gives its headings the level it is given', () => {
  render(<CatalogueFilters brands={BRANDS} headingLevel={3} />);

  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2);
});

it('renders "All" alone without props', () => {
  render(<CatalogueFilters />);

  expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['All']);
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
