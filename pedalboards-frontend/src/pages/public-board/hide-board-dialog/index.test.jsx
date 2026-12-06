// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import HideBoardDialog from '.';

describe('HideBoardDialog', () => {
  it('asks for a required reason, with what hiding does, and focuses its field', () => {
    render(<HideBoardDialog />);

    const dialog = screen.getByRole('alertdialog', { name: 'Hide this board?' });
    const field = screen.getByRole('textbox', { name: 'Reason, sent to the author' });

    expect(dialog.textContent).toContain('Its author gets an email with your reason and the address to appeal.');
    expect(field.required).toBe(true);
    expect(field.getAttribute('maxlength')).toBe('500');
    expect(document.activeElement).toBe(field);
  });

  it.each([['no reason', ''], ['a reason of spaces', '  \n ']])('waits with %s', (description, reason) => {
    const onConfirm = vi.fn();
    render(<HideBoardDialog reason={reason} onConfirm={onConfirm} />);
    const confirm = screen.getByRole('button', { name: 'Hide this board' });

    fireEvent.click(confirm);

    expect(confirm.getAttribute('aria-disabled')).toBe('true');
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('gives what the owner types, and hides once a reason is typed', () => {
    const onReasonChange = vi.fn();
    const onConfirm = vi.fn();
    render(<HideBoardDialog reason="Spam." onReasonChange={onReasonChange} onConfirm={onConfirm} />);

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Spam, again.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Hide this board' }));

    expect(onReasonChange).toHaveBeenCalledWith('Spam, again.');
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('tells that it hides, does nothing more meanwhile, and reads out an error', () => {
    const onConfirm = vi.fn();
    render(<HideBoardDialog reason="Spam." isBusy error="Could not hide the board." onConfirm={onConfirm} />);

    fireEvent.click(screen.getByRole('button', { name: 'Hiding…' }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe('Could not hide the board.');
  });

  it('cancels on the button and on Escape', () => {
    const onCancel = vi.fn();
    render(<HideBoardDialog onCancel={onCancel} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['a reason that is not a text', { reason: 42 }],
    ['handlers that are not functions', { reason: 'Spam.', onReasonChange: 'x', onConfirm: 'x', onCancel: 'x' }]
  ])('tolerates %s', (description, props) => {
    render(<HideBoardDialog {...props} />);
    const field = screen.getByRole('textbox');

    fireEvent.change(field, { target: { value: 'Typed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Hide this board' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(field.value).toBe(typeof props.reason === 'string' ? props.reason : '');
  });
});
