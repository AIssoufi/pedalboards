// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import CompareCheckbox from '.';

it('shows "Compare", and names the checkbox after the plugin for screen readers', () => {
  const { container } = render(<CompareCheckbox title="abGate" />);

  const checkbox = screen.getByRole('checkbox', { name: 'Compare abGate' });
  expect(checkbox.checked).toBe(false);
  expect(container.querySelector('label').textContent).toBe('Compare');
});

it('is ticked for a plugin of the selection', () => {
  render(<CompareCheckbox title="abGate" isChecked />);

  expect(screen.getByRole('checkbox').checked).toBe(true);
});

it('calls back on a change', () => {
  const onToggle = vi.fn();
  render(<CompareCheckbox title="abGate" onToggle={onToggle} />);

  fireEvent.click(screen.getByRole('checkbox'));

  expect(onToggle).toHaveBeenCalledTimes(1);
});

it.each(['true', 1, null])('reads %j as not ticked', (isChecked) => {
  render(<CompareCheckbox title="abGate" isChecked={isChecked} />);

  expect(screen.getByRole('checkbox').checked).toBe(false);
});

it('renders "Compare" alone without props', () => {
  render(<CompareCheckbox />);

  expect(screen.getByRole('checkbox', { name: 'Compare' })).toBeDefined();
  expect(() => fireEvent.click(screen.getByRole('checkbox'))).not.toThrow();
});
