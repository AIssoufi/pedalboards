// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import CategoryChips from '.';

const CATEGORIES = [{ name: 'Delay', count: 4 }, { name: 'Reverb', count: 7 }];

const getGroup = () => screen.getByRole('group', { name: 'Category' });
const getChipTexts = () => screen.getAllByRole('button').map(chip => chip.textContent);
const getPressedTexts = () => screen.getAllByRole('button', { pressed: true }).map(chip => chip.textContent);

it('shows "All" then a chip for each category, in a group named by its heading', () => {
  render(<CategoryChips categories={CATEGORIES} />);

  expect(getGroup()).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'Category' })).toBeDefined();
  expect(getChipTexts()).toEqual(['All', 'Delay', 'Reverb']);
});

it('presses "All" without a category', () => {
  render(<CategoryChips categories={CATEGORIES} />);

  expect(getPressedTexts()).toEqual(['All']);
});

it('presses the chip of the category picked, whatever its case', () => {
  render(<CategoryChips categories={CATEGORIES} selectedCategory="reverb" />);

  expect(getPressedTexts()).toEqual(['Reverb']);
});

it('shows a category of the URL that the API does not list, pressed', () => {
  render(<CategoryChips categories={CATEGORIES} selectedCategory="Fuzz" />);

  expect(getChipTexts()).toEqual(['All', 'Delay', 'Reverb', 'Fuzz']);
  expect(getPressedTexts()).toEqual(['Fuzz']);
});

it('calls back with the category of a chip, or null for "All"', () => {
  const onChange = vi.fn();
  render(<CategoryChips categories={CATEGORIES} selectedCategory="Delay" onChange={onChange} />);

  fireEvent.click(screen.getByRole('button', { name: 'Reverb' }));
  fireEvent.click(screen.getByRole('button', { name: 'All' }));

  expect(onChange.mock.calls).toEqual([['Reverb'], [null]]);
});

it('takes the heading level it is given', () => {
  render(<CategoryChips headingLevel={3} />);

  expect(screen.getByRole('heading', { level: 3, name: 'Category' })).toBeDefined();
});

it.each([
  ['without props', {}],
  ['with categories that are not a list', { categories: 'Delay', selectedCategory: 42 }],
  ['with a blank category picked', { categories: CATEGORIES, selectedCategory: '  ' }]
])('shows "All" pressed and clicks safely %s', (_case, props) => {
  render(<CategoryChips {...props} />);

  expect(getPressedTexts()).toEqual(['All']);
  expect(() => fireEvent.click(screen.getByRole('button', { name: 'All' }))).not.toThrow();
});
