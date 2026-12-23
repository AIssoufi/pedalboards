// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import FilterChips from '.';

const CHIPS = [
  { value: 'lv2', label: 'LV2', isPicked: false },
  { value: 'vst3', label: 'VST3', isPicked: true }
];
const UNPICKED_CHIPS = CHIPS.map(chip => ({ ...chip, isPicked: false }));

const getChipTexts = () => screen.getAllByRole('button').map(chip => chip.textContent);
const getPressedTexts = () => screen.getAllByRole('button', { pressed: true }).map(chip => chip.textContent);

it('shows "All" then the chips, in a group named by its heading', () => {
  render(<FilterChips heading="Format" chips={CHIPS} />);

  expect(screen.getByRole('group', { name: 'Format' })).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'Format' })).toBeDefined();
  expect(getChipTexts()).toEqual(['All', 'LV2', 'VST3']);
});

it('presses the chip picked, or "All" without one', () => {
  const { rerender } = render(<FilterChips heading="Format" chips={CHIPS} />);
  expect(getPressedTexts()).toEqual(['VST3']);

  rerender(<FilterChips heading="Format" chips={UNPICKED_CHIPS} />);
  expect(getPressedTexts()).toEqual(['All']);
});

it('calls back with the value of a chip, or null for "All"', () => {
  const onPick = vi.fn();
  render(<FilterChips heading="Format" chips={CHIPS} onPick={onPick} />);

  fireEvent.click(screen.getByRole('button', { name: 'LV2' }));
  fireEvent.click(screen.getByRole('button', { name: 'All' }));

  expect(onPick.mock.calls).toEqual([['lv2'], [null]]);
});

it('takes the heading level it is given', () => {
  render(<FilterChips heading="Format" headingLevel={3} />);

  expect(screen.getByRole('heading', { level: 3, name: 'Format' })).toBeDefined();
});

it('shows "All" alone and clicks safely without props', () => {
  render(<FilterChips />);

  expect(getPressedTexts()).toEqual(['All']);
  expect(() => fireEvent.click(screen.getByRole('button', { name: 'All' }))).not.toThrow();
});
