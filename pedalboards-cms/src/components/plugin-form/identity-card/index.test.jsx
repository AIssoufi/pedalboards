// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';

// Components
import IdentityCard from '.';

const VALUES = {
  name: 'MDA Overdrive',
  label: '',
  brand: 'MDA',
  version: '1:0.0-3',
  uri: 'http://example.org/overdrive',
  categories: ['Distortion']
};

const readField = name => screen.getByRole('textbox', { name });

describe('IdentityCard', () => {
  it('shows the fields of the plugin, the name and the brand required', () => {
    render(<IdentityCard values={VALUES} />);

    expect(screen.getByRole('group', { name: 'Identity' })).toBeTruthy();
    expect(readField('Name').value).toBe('MDA Overdrive');
    expect(readField('Brand').required).toBe(true);
    expect(readField('Version').value).toBe('1:0.0-3');
    expect(readField('LV2 identifier (URI)').value).toBe('http://example.org/overdrive');
    expect(screen.getByText('Distortion')).toBeTruthy();
  });

  it('shows the id that the name of a new plugin gives, as it is typed', () => {
    const { container, rerender } = render(<IdentityCard values={VALUES} />);

    expect(container.querySelector('.identity-card-id').textContent)
      .toBe('IDmda-overdriveMade from the name, it gives the address of the page.');

    rerender(<IdentityCard values={{ ...VALUES, name: '' }} />);

    expect(container.querySelector('.identity-card-id code').textContent).toBe('set from the name');
  });

  it('shows the fixed id of an edited plugin', () => {
    const { container } = render(<IdentityCard values={VALUES} pluginId="mda-overdrive-2" />);

    expect(container.querySelector('.identity-card-id').textContent)
      .toBe('IDmda-overdrive-2Set at creation, it cannot change.');
  });

  it('shows the problems of the name and the brand', () => {
    render(<IdentityCard values={VALUES} errors={{ brand: 'The brand is required.' }} />);

    expect(readField('Brand').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('The brand is required.')).toBeTruthy();
    expect(readField('Name').getAttribute('aria-invalid')).toBe('false');
  });

  it.each([
    ['Label', 'label'],
    ['Version', 'version'],
    ['LV2 identifier (URI)', 'uri'],
    ['Categories', 'categories']
  ])('shows the problem of the field %s, which describes it', (label, field) => {
    render(<IdentityCard values={VALUES} errors={{ [field]: 'Too long.' }} />);

    const noteId = readField(label).getAttribute('aria-describedby');

    expect(readField(label).getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(noteId).textContent).toBe('Too long.');
    expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(1);
  });

  it('gives each changed field and each category to its callback', () => {
    const onFieldChange = vi.fn();
    const onAddCategories = vi.fn();
    const onRemoveCategory = vi.fn();
    render(
      <IdentityCard
        values={VALUES}
        onFieldChange={onFieldChange}
        onAddCategories={onAddCategories}
        onRemoveCategory={onRemoveCategory}
      />
    );

    fireEvent.change(readField('Label'), { target: { value: 'Overdrive' } });
    fireEvent.change(readField('Categories'), { target: { value: 'Simulator' } });
    fireEvent.keyDown(readField('Categories'), { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Remove Distortion' }));

    expect(onFieldChange).toHaveBeenCalledExactlyOnceWith({ field: 'label', value: 'Overdrive' });
    expect(onAddCategories).toHaveBeenCalledExactlyOnceWith('Simulator');
    expect(onRemoveCategory).toHaveBeenCalledExactlyOnceWith('Distortion');
  });

  it('ignores typing without a callback', () => {
    render(<IdentityCard values={VALUES} onFieldChange="change" />);

    expect(() => fireEvent.change(readField('Label'), { target: { value: 'x' } })).not.toThrow();
  });

  it('renders empty fields of a new plugin without props', () => {
    render(<IdentityCard />);

    expect(readField('Name').value).toBe('');
    expect(screen.getByText('set from the name')).toBeTruthy();
  });
});
