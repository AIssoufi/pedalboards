// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';
import { toFactValues } from '../../../utils/plugin-facts';

// Components
import FactsCard from '.';

const VALUES = toFactValues({
  officialUrl: 'https://mda.example/epiano',
  systems: { linux: ['lv2'] },
  price: 'free',
  licence: 'GPL-3.0-or-later',
  package: 'MDA'
});

const readField = name => screen.getByRole('textbox', { name });

describe('FactsCard', () => {
  it('shows the facts of the plugin', () => {
    render(<FactsCard values={VALUES} />);

    expect(screen.getByRole('group', { name: 'Where to get it' })).toBeTruthy();
    expect(readField('Official page').value).toBe('https://mda.example/epiano');
    expect(readField('Official page').getAttribute('type')).toBe('url');
    expect(screen.getByRole('checkbox', { name: 'Linux' }).checked).toBe(true);
    expect(screen.getByRole('checkbox', { name: 'LV2' }).checked).toBe(true);
    expect(screen.getByRole('radio', { name: 'Free' }).checked).toBe(true);
    expect(readField('Licence').value).toBe('GPL-3.0-or-later');
    expect(readField('Download name').value).toBe('MDA');
  });

  it('gives each change to its callback', () => {
    const onFieldChange = vi.fn();
    const onSystemToggle = vi.fn();
    const onFormatToggle = vi.fn();
    render(
      <FactsCard
        values={VALUES}
        onFieldChange={onFieldChange}
        onSystemToggle={onSystemToggle}
        onFormatToggle={onFormatToggle}
      />
    );

    fireEvent.change(readField('Official page'), { target: { value: '' } });
    fireEvent.change(readField('Download name'), { target: { value: 'MDA LV2' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Unknown' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'macOS' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'LV2' }));

    expect(onFieldChange.mock.calls).toEqual([
      [{ field: 'officialUrl', value: '' }],
      [{ field: 'package', value: 'MDA LV2' }],
      [{ field: 'price', value: '' }]
    ]);
    expect(onSystemToggle).toHaveBeenCalledExactlyOnceWith('macos');
    expect(onFormatToggle).toHaveBeenCalledExactlyOnceWith({ system: 'linux', format: 'lv2' });
  });

  it('announces a refused page, which describes its field in place of the hint', () => {
    render(<FactsCard values={VALUES} errors={{ officialUrl: 'Enter a full address.' }} />);

    const field = readField('Official page');
    const alert = screen.getByRole('alert');

    expect(alert.textContent).toBe('Enter a full address.');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-describedby')).toBe(alert.id);
    expect(screen.queryByText(/Left empty, the site says/)).toBeNull();
  });

  it.each([['Licence', 'licence'], ['Download name', 'package']])('shows the problem of the field %s, which describes it', (label, field) => {
    render(<FactsCard values={VALUES} errors={{ [field]: 'Too long.' }} />);

    const input = screen.getByRole('textbox', { name: label });
    const noteId = input.getAttribute('aria-describedby');

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(noteId).textContent).toBe('Too long.');
  });

  it('renders empty facts without props, and ignores a change', () => {
    render(<FactsCard />);

    expect(readField('Official page').value).toBe('');
    expect(screen.getByRole('radio', { name: 'Unknown' }).checked).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(() => {
      fireEvent.change(readField('Licence'), { target: { value: 'MIT' } });
      fireEvent.click(screen.getByRole('radio', { name: 'Free' }));
    }).not.toThrow();
  });
});
