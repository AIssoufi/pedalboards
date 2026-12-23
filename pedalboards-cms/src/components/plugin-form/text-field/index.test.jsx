// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';

// Components
import TextField from '.';

describe('TextField', () => {
  it('names its input with its label, and marks a required field with a star', () => {
    render(<TextField id="plugin-name" label="Name" value="AutoFilter" isRequired />);

    const input = screen.getByRole('textbox', { name: 'Name' });

    expect(input.value).toBe('AutoFilter');
    expect(input.required).toBe(true);
    expect(document.querySelector('.text-field-star').getAttribute('aria-hidden')).toBe('true');
  });

  it('describes its input with its hint', () => {
    render(<TextField id="plugin-label" label="Label" hint="Leave empty to reuse the name" />);

    expect(screen.getByRole('textbox', { name: 'Label' }).getAttribute('aria-describedby'))
      .toBe('plugin-label-note');
    expect(screen.getByText('Leave empty to reuse the name').id).toBe('plugin-label-note');
  });

  it('shows its problem in place of its hint, and marks the input invalid', () => {
    render(
      <TextField id="plugin-brand" label="Brand" hint="The maker" error="The brand is required." />
    );

    const input = screen.getByRole('textbox', { name: 'Brand' });

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('The brand is required.').dataset.error).toBe('true');
    expect(screen.queryByText('The maker')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('announces its problem, not its hint, once asked to', () => {
    const props = { id: 'plugin-page', label: 'Official page', hint: 'Optional', isErrorAnnounced: true };
    const { rerender } = render(<TextField {...props} />);
    const hint = screen.getByText('Optional');

    expect(screen.queryByRole('alert')).toBeNull();

    rerender(<TextField {...props} error="Enter a full address." />);

    const alert = screen.getByRole('alert');

    // An element of its own, which screen readers announce when it comes in
    expect(alert).not.toBe(hint);
    expect(alert.textContent).toBe('Enter a full address.');
    expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe(alert.id);
  });

  it('gives each new text to its callback', () => {
    const onChange = vi.fn();
    render(<TextField id="plugin-brand" label="Brand" onChange={onChange} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Brand' }), { target: { value: 'CAPS' } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith('CAPS');
  });

  it('takes several lines, in a text area', () => {
    render(<TextField id="plugin-description" label="Description" isMultiline />);

    expect(screen.getByRole('textbox', { name: 'Description' }).tagName).toBe('TEXTAREA');
  });

  it('writes code in a mono font, and takes the given type', () => {
    render(<TextField id="plugin-avatar" label="Avatar" type="url" isMono />);

    const input = screen.getByRole('textbox', { name: 'Avatar' });

    expect(input.getAttribute('type')).toBe('url');
    expect(input.dataset.mono).toBe('true');
  });

  it('shows the given footer under the field', () => {
    render(<TextField id="plugin-description" label="Description" footer={<p>12 characters</p>} />);

    expect(screen.getByText('12 characters')).toBeTruthy();
  });

  it.each([42, null])('shows an empty field for %p, typed into without a callback', value => {
    render(<TextField id="plugin-name" label="Name" value={value} onChange="change" />);

    const input = screen.getByRole('textbox', { name: 'Name' });

    expect(input.value).toBe('');
    expect(() => fireEvent.change(input, { target: { value: 'x' } })).not.toThrow();
  });

  it('renders an empty, optional field without props', () => {
    render(<TextField />);

    expect(screen.getByRole('textbox').required).toBe(false);
  });
});
