// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../../test-utils';

// Components
import ControlRow from '.';

const DRIVE = {
  key: 4, name: 'Drive', default: '0.4', min: '0', max: '1'
};

const renderRow = props => render(
  <table>
    <tbody>
      <ControlRow {...props} />
    </tbody>
  </table>
);

const readInput = name => screen.getByRole('textbox', { name });

describe('ControlRow', () => {
  it('shows the number and the values of the control, named for screen readers', () => {
    renderRow({ port: DRIVE, number: 2 });

    expect(screen.getAllByRole('cell')[0].textContent).toBe('2');
    expect(readInput('Name of control 2').value).toBe('Drive');
    expect(readInput('Default of control 2').value).toBe('0.4');
    expect(readInput('Min of control 2').id).toBe('port-4-min');
    expect(readInput('Max of control 2').getAttribute('inputmode')).toBe('decimal');
  });

  it('gives each changed field to its callback with the key of the control', () => {
    const onChange = vi.fn();
    renderRow({ port: DRIVE, onChange });

    fireEvent.change(readInput('Max of control 1'), { target: { value: '10' } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 4, field: 'max', value: '10' });
  });

  it('removes the control with its button, named after it', () => {
    const onRemove = vi.fn();
    renderRow({ port: DRIVE, onRemove });

    fireEvent.click(screen.getByRole('button', { name: 'Remove Drive' }));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith(4);
  });

  it('names the remove button of a control without a name by its number', () => {
    renderRow({ port: { ...DRIVE, name: ' ' }, number: 3 });

    expect(screen.getByRole('button', { name: 'Remove control 3' })).toBeTruthy();
  });

  it('shows its problem below, and marks the field it is about', () => {
    renderRow({ port: { ...DRIVE, default: '2' }, error: 'The default must lie between 0 and 1.' });

    const problem = screen.getByText('The default must lie between 0 and 1.');
    const defaultInput = readInput('Default of control 1');

    expect(defaultInput.getAttribute('aria-invalid')).toBe('true');
    expect(defaultInput.getAttribute('aria-describedby')).toBe(problem.id);
    expect(readInput('Name of control 1').getAttribute('aria-invalid')).toBe('false');
  });

  it('marks the name for a problem of its length', () => {
    renderRow({ port: DRIVE, error: 'Use 40 characters at most.' });

    const invalidFields = document.querySelectorAll('[aria-invalid="true"]');

    expect(screen.getByText('Use 40 characters at most.')).toBeTruthy();
    expect(Array.from(invalidFields, field => field.value)).toEqual([DRIVE.name]);
  });

  it('shows no problem row without a problem', () => {
    renderRow({ port: DRIVE });

    expect(screen.getAllByRole('row')).toHaveLength(1);
  });

  it('ignores typing and removing without callbacks', () => {
    renderRow({ port: DRIVE, onChange: 'change', onRemove: 'remove' });

    expect(() => {
      fireEvent.change(readInput('Name of control 1'), { target: { value: 'Gain' } });
      fireEvent.click(screen.getByRole('button', { name: 'Remove Drive' }));
    }).not.toThrow();
  });

  it('renders an empty first control without props', () => {
    renderRow({});

    expect(readInput('Name of control 1').value).toBe('');
  });
});
