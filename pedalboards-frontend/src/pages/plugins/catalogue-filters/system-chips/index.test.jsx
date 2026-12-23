// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import SystemChips from '.';

const getChipTexts = () => screen.getAllByRole('button').map(chip => chip.textContent);
const getPressedTexts = () => screen.getAllByRole('button', { pressed: true }).map(chip => chip.textContent);

it('shows "All" then each system, in a group named by its heading', () => {
  render(<SystemChips />);

  expect(screen.getByRole('group', { name: 'System' })).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'System' })).toBeDefined();
  expect(getChipTexts()).toEqual(['All', 'Linux', 'Windows', 'macOS']);
});

it.each([
  ['linux', 'Linux'],
  ['windows', 'Windows'],
  ['macos', 'macOS']
])('presses the chip of the system %j', (selectedSystem, name) => {
  render(<SystemChips selectedSystem={selectedSystem} />);

  expect(getPressedTexts()).toEqual([name]);
});

it.each([undefined, null, '', 'beos', 42])('presses "All" for the system %j', (selectedSystem) => {
  render(<SystemChips selectedSystem={selectedSystem} />);

  expect(getPressedTexts()).toEqual(['All']);
});

it('calls back with the id of a system, or null for "All"', () => {
  const onChange = vi.fn();
  render(<SystemChips selectedSystem="linux" onChange={onChange} />);

  fireEvent.click(screen.getByRole('button', { name: 'macOS' }));
  fireEvent.click(screen.getByRole('button', { name: 'All' }));

  expect(onChange.mock.calls).toEqual([['macos'], [null]]);
});

it('takes the heading level it is given', () => {
  render(<SystemChips headingLevel={3} />);

  expect(screen.getByRole('heading', { level: 3, name: 'System' })).toBeDefined();
});

it('clicks safely without a handler', () => {
  render(<SystemChips />);

  expect(() => fireEvent.click(screen.getByRole('button', { name: 'Windows' }))).not.toThrow();
});
