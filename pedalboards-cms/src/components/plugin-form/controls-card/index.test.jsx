// Dependencies
import { fireEvent, screen, within } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';

// Components
import ControlsCard from '.';

const PORTS = [
  {
    key: 0, name: 'Blend 1', default: '0.25', min: '0', max: '1'
  },
  {
    key: 3, name: 'Blend 2', default: '5', min: '0', max: '1'
  }
];

describe('ControlsCard', () => {
  it('lists the controls in a table, a row for each', () => {
    render(<ControlsCard ports={PORTS} errors={['', '']} />);

    const table = screen.getByRole('table', { name: 'Control ports' });

    expect(within(table).getAllByRole('columnheader').map(header => header.textContent))
      .toEqual(['#', 'Name', 'Default', 'Min', 'Max', 'Remove']);
    expect(screen.getByRole('textbox', { name: 'Name of control 2' }).value).toBe('Blend 2');
  });

  it('shows the problem of a control under its row', () => {
    render(<ControlsCard ports={PORTS} errors={['', 'The default must lie between 0 and 1.']} />);

    expect(screen.getByText('The default must lie between 0 and 1.')).toBeTruthy();
    const defaultInput = screen.getByRole('textbox', { name: 'Default of control 2' });

    expect(defaultInput.getAttribute('aria-invalid')).toBe('true');
  });

  it('tells that the plugin has no control yet', () => {
    render(<ControlsCard />);

    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByText(/No control yet/)).toBeTruthy();
  });

  it('adds, changes and removes controls through its callbacks', () => {
    const onAdd = vi.fn();
    const onChange = vi.fn();
    const onRemove = vi.fn();
    render(<ControlsCard ports={PORTS} onAdd={onAdd} onChange={onChange} onRemove={onRemove} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add a control' }));
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Min of control 1' }),
      { target: { value: '-1' } }
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove Blend 2' }));

    expect(onAdd).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 0, field: 'min', value: '-1' });
    expect(onRemove).toHaveBeenCalledExactlyOnceWith(3);
  });

  it('ignores the add button without a callback, and lists that are not lists', () => {
    render(<ControlsCard ports="Blend" errors="x" onAdd="add" />);

    expect(screen.queryByRole('table')).toBeNull();
    const addButton = screen.getByRole('button', { name: 'Add a control' });

    expect(() => fireEvent.click(addButton)).not.toThrow();
  });

  it('shows no problem when the errors are missing', () => {
    render(<ControlsCard ports={PORTS} errors={null} />);

    expect(screen.getAllByRole('row')).toHaveLength(3);
  });
});
