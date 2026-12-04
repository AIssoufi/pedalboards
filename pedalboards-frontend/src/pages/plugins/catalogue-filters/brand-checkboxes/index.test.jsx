// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import BrandCheckboxes from '.';

const BRANDS = [{ name: 'MDA', count: 12 }, { name: 'TAP', count: 3 }];

const getBoxNames = () => screen.getAllByRole('checkbox').map(box => box.closest('label').textContent);
const getTickedNames = () => screen.getAllByRole('checkbox', { checked: true })
  .map(box => box.closest('label').textContent);

it('shows a checkbox named by each brand, in a group named by its heading', () => {
  render(<BrandCheckboxes brands={BRANDS} />);

  expect(screen.getByRole('group', { name: 'Brand' })).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'Brand' })).toBeDefined();
  expect(screen.getByRole('checkbox', { name: 'MDA' })).toBeDefined();
  expect(getBoxNames()).toEqual(['MDA', 'TAP']);
  expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
});

it('ticks the brands picked, whatever their case', () => {
  render(<BrandCheckboxes brands={BRANDS} selectedBrands={['tap']} />);

  expect(getTickedNames()).toEqual(['TAP']);
});

it('shows a brand of the URL that the API does not list, ticked', () => {
  render(<BrandCheckboxes brands={BRANDS} selectedBrands={['Acme']} />);

  expect(getBoxNames()).toEqual(['MDA', 'TAP', 'Acme']);
  expect(getTickedNames()).toEqual(['Acme']);
});

it('calls back with the brands ticked once a box is ticked or unticked', () => {
  const onChange = vi.fn();
  render(<BrandCheckboxes brands={BRANDS} selectedBrands={['MDA']} onChange={onChange} />);

  fireEvent.click(screen.getByRole('checkbox', { name: 'TAP' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'MDA' }));

  expect(onChange.mock.calls).toEqual([[['MDA', 'TAP']], [[]]]);
});

it('ticks with the keyboard, as a native checkbox', () => {
  render(<BrandCheckboxes brands={BRANDS} />);

  const box = screen.getByRole('checkbox', { name: 'MDA' });
  expect(box.tagName).toBe('INPUT');
  expect(box.type).toBe('checkbox');
});

it('takes the heading level it is given', () => {
  render(<BrandCheckboxes brands={BRANDS} headingLevel={3} />);

  expect(screen.getByRole('heading', { level: 3, name: 'Brand' })).toBeDefined();
});

it.each([
  ['without props', {}],
  ['without brands', { brands: [] }],
  ['with values of another type', { brands: 'MDA', selectedBrands: 'MDA' }]
])('renders nothing %s', (_case, props) => {
  const { container } = render(<BrandCheckboxes {...props} />);

  expect(container.innerHTML).toBe('');
});

it('ticks safely without a callback', () => {
  render(<BrandCheckboxes brands={BRANDS} />);

  expect(() => fireEvent.click(screen.getByRole('checkbox', { name: 'MDA' }))).not.toThrow();
});
