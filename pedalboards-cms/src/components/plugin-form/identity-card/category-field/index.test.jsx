// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../../test-utils';

// Components
import CategoryField from '.';

const readInput = () => screen.getByRole('textbox', { name: 'Categories' });

const renderField = props => render(
  <CategoryField id="plugin-categories" label="Categories" {...props} />
);

describe('CategoryField', () => {
  it('shows a chip for each category, with a button that removes it', () => {
    const onRemove = vi.fn();
    renderField({ categories: ['Filter', 'Delay'], onRemove });

    expect(screen.getAllByRole('listitem').map(item => item.textContent))
      .toEqual(['Filter', 'Delay']);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Delay' }));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith('Delay');
  });

  it.each(['Enter', ','])('adds the typed text with %p, then empties the input', key => {
    const onAdd = vi.fn();
    renderField({ onAdd });

    fireEvent.change(readInput(), { target: { value: 'Reverb' } });
    fireEvent.keyDown(readInput(), { key });

    expect(onAdd).toHaveBeenCalledExactlyOnceWith('Reverb');
    expect(readInput().value).toBe('');
  });

  it('adds the text left when the field loses the focus', () => {
    const onAdd = vi.fn();
    renderField({ onAdd });

    fireEvent.change(readInput(), { target: { value: 'Delay, Echo' } });
    fireEvent.blur(readInput());

    expect(onAdd).toHaveBeenCalledExactlyOnceWith('Delay, Echo');
  });

  it('shows its problem in place of its hint, and marks the input invalid', () => {
    const { rerender } = renderField({ hint: 'Press Enter.', error: 'Use 8 categories at most.' });

    const note = document.getElementById(readInput().getAttribute('aria-describedby'));

    expect(note.textContent).toBe('Use 8 categories at most.');
    expect(note.getAttribute('data-error')).toBe('true');
    expect(note.getAttribute('role')).toBeNull();
    expect(readInput().getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.category-field-box').getAttribute('data-error')).toBe('true');
    expect(screen.queryByText('Press Enter.')).toBeNull();

    rerender(<CategoryField id="plugin-categories" label="Categories" hint="Press Enter." />);

    expect(screen.getByText('Press Enter.').getAttribute('data-error')).toBe('false');
    expect(readInput().getAttribute('aria-invalid')).toBe('false');
  });

  it('adds nothing for a text of spaces', () => {
    const onAdd = vi.fn();
    renderField({ onAdd });

    fireEvent.change(readInput(), { target: { value: '  ' } });
    fireEvent.keyDown(readInput(), { key: 'Enter' });

    expect(onAdd).not.toHaveBeenCalled();
  });

  it('removes the last chip with Backspace in the empty input only', () => {
    const onRemove = vi.fn();
    renderField({ categories: ['Filter', 'Delay'], onRemove });

    fireEvent.keyDown(readInput(), { key: 'Backspace' });
    fireEvent.change(readInput(), { target: { value: 'Re' } });
    fireEvent.keyDown(readInput(), { key: 'Backspace' });

    expect(onRemove).toHaveBeenCalledExactlyOnceWith('Delay');
  });

  it('describes its input with its hint', () => {
    renderField({ hint: 'The site lists the plugin under each category.' });

    expect(readInput().getAttribute('aria-describedby')).toBe('plugin-categories-note');
  });

  it('ignores every action without callbacks, and categories that are not a list', () => {
    renderField({ categories: 'Filter', onAdd: 'add', onRemove: 'remove' });

    expect(screen.queryByRole('list')).toBeNull();
    expect(() => {
      fireEvent.change(readInput(), { target: { value: 'Delay' } });
      fireEvent.keyDown(readInput(), { key: 'Enter' });
    }).not.toThrow();
  });

  it('renders an empty field without props', () => {
    render(<CategoryField />);

    expect(screen.getByRole('textbox').value).toBe('');
  });
});
