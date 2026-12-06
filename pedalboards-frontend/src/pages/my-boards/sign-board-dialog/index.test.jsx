// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import SignBoardDialog from '.';

describe('SignBoardDialog', () => {
  it('asks for an optional name, with the texts of the design, and focuses its field', () => {
    render(<SignBoardDialog />);

    const dialog = screen.getByRole('alertdialog', { name: 'Sign your public board?' });
    const field = screen.getByRole('textbox', { name: 'Display name' });

    expect(dialog.textContent).toContain('Without a name, the board shows no author.');
    expect(field.value).toBe('');
    expect(field.getAttribute('maxlength')).toBe('50');
    expect(document.activeElement).toBe(field);
    expect(screen.getByRole('button', { name: 'Make it public' }).getAttribute('aria-disabled')).toBeNull();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDefined();
  });

  it('gives what the member types, and confirms on the button and on Enter', () => {
    const onNameChange = vi.fn();
    const onConfirm = vi.fn();
    render(<SignBoardDialog name="Lé" onNameChange={onNameChange} onConfirm={onConfirm} />);
    const field = screen.getByRole('textbox', { name: 'Display name' });

    fireEvent.change(field, { target: { value: 'Léa' } });
    fireEvent.click(screen.getByRole('button', { name: 'Make it public' }));
    fireEvent.submit(field.closest('form'));

    expect(field.value).toBe('Lé');
    expect(onNameChange).toHaveBeenCalledWith('Léa');
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it('does nothing more while it saves, and reads out an error', () => {
    const onConfirm = vi.fn();
    render(<SignBoardDialog isBusy error="Could not save the name." onConfirm={onConfirm} />);

    fireEvent.click(screen.getByRole('button', { name: 'Make it public' }));
    fireEvent.submit(screen.getByRole('textbox').closest('form'));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe('Could not save the name.');
  });

  it('cancels on the button and on Escape', () => {
    const onCancel = vi.fn();
    render(<SignBoardDialog onCancel={onCancel} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['a name that is not a text', { name: 42 }],
    ['handlers that are not functions', { onNameChange: 'x', onConfirm: 'x', onCancel: 'x' }]
  ])('tolerates %s', (description, props) => {
    render(<SignBoardDialog {...props} />);
    const field = screen.getByRole('textbox', { name: 'Display name' });

    fireEvent.change(field, { target: { value: 'Léa' } });
    fireEvent.submit(field.closest('form'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(field.value).toBe('');
  });
});
