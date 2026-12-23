// Dependencies
import { fireEvent, screen, within } from '@testing-library/react';

// Utils
import { render } from '../../../../test-utils';

// Components
import SystemsField from '.';

const CHOICES = {
  linux: { isChecked: false, formats: ['lv2'] },
  windows: { isChecked: true, formats: ['vst3'] },
  macos: { isChecked: true, formats: [] }
};

// Names of the checkboxes of a group, in the order of the page
const readNames = group => within(group).getAllByRole('checkbox')
  .map(checkbox => checkbox.labels[0].textContent);

describe('SystemsField', () => {
  it('shows the formats of the checked systems only, AU under macOS only', () => {
    render(<SystemsField choices={CHOICES} />);

    const windows = screen.getByRole('group', { name: 'Formats for Windows' });
    const macos = screen.getByRole('group', { name: 'Formats for macOS' });

    expect(screen.getByRole('group', { name: 'Runs on' })).toBeTruthy();
    expect(screen.getByText('Check a system to choose its formats.')).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Formats for Linux' })).toBeNull();
    expect(readNames(windows)).not.toContain('AU');
    expect(readNames(macos)).toContain('AU');
    expect(within(windows).getByRole('checkbox', { name: 'VST3' }).checked).toBe(true);
    expect(within(macos).getAllByRole('checkbox').some(checkbox => checkbox.checked)).toBe(false);
  });

  it('gives a toggled system and a toggled format to their callbacks', () => {
    const onSystemToggle = vi.fn();
    const onFormatToggle = vi.fn();
    render(
      <SystemsField
        choices={CHOICES}
        onSystemToggle={onSystemToggle}
        onFormatToggle={onFormatToggle}
      />
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Linux' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'AU' }));

    expect(onSystemToggle).toHaveBeenCalledExactlyOnceWith('linux');
    expect(onFormatToggle).toHaveBeenCalledExactlyOnceWith({ system: 'macos', format: 'au' });
  });

  it('ignores a change without callbacks', () => {
    render(<SystemsField choices={CHOICES} />);

    expect(() => {
      fireEvent.click(screen.getByRole('checkbox', { name: 'Linux' }));
      fireEvent.click(screen.getByRole('checkbox', { name: 'AU' }));
    }).not.toThrow();
  });

  it.each([undefined, null, {}, { linux: null }])('unchecks every system for %p', choices => {
    render(<SystemsField choices={choices} />);

    const checkboxes = screen.getAllByRole('checkbox');

    expect(checkboxes.map(checkbox => checkbox.labels[0].textContent))
      .toEqual(['Linux', 'Windows', 'macOS']);
    expect(checkboxes.some(checkbox => checkbox.checked)).toBe(false);
  });

  it('reads formats that are not a list as none', () => {
    render(<SystemsField choices={{ linux: { isChecked: true, formats: 'lv2' } }} />);

    expect(screen.getByRole('checkbox', { name: 'LV2' }).checked).toBe(false);
  });
});
