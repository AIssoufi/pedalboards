// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import FilterHeading from '.';

it.each([2, 3, 4])('renders a heading of level %j', (level) => {
  render(<FilterHeading id="brand-heading" level={level}>Brand</FilterHeading>);

  const heading = screen.getByRole('heading', { level, name: 'Brand' });
  expect(heading.id).toBe('brand-heading');
  expect(heading.className).toBe('catalogue-filters-heading');
});

it.each([1, 5, '3', null, undefined])('reads the level %j as 2', (level) => {
  render(<FilterHeading level={level}>Brand</FilterHeading>);

  expect(screen.getByRole('heading', { level: 2, name: 'Brand' })).toBeDefined();
});

it('renders an empty heading without props', () => {
  render(<FilterHeading />);

  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('');
});
