// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import ConfirmDialog from '.';

// Utils
import { applyStylesheets } from '../../test-utils/stylesheet';

const PROPS = {
  title: 'Delete Funky wah rig?',
  description: 'This cannot be undone.',
  cancelText: 'Keep it',
  confirmText: 'Delete board',
  busyText: 'Deleting…'
};

const STYLESHEET = 'components/confirm-dialog/style.scss';
const WAITING_OPACITY = '0.4';
const FULL_OPACITY = '1';

/**
 * Reads the opacity of a button of the dialog.
 *
 * @param {string} name - Text of the button.
 */
const readOpacity = name => getComputedStyle(screen.getByRole('button', { name })).opacity;

describe('ConfirmDialog', () => {
  it('asks its question in an alert dialog, the cancel button focused', () => {
    render(<ConfirmDialog {...PROPS} isDanger />);

    const dialog = screen.getByRole('alertdialog', { name: PROPS.title });
    expect(document.getElementById(dialog.getAttribute('aria-describedby')).textContent).toBe(PROPS.description);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep it' }));
    expect(screen.getByRole('button', { name: 'Delete board' }).className).toContain('confirm-dialog-danger');
  });

  it('answers with its buttons and Escape', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog {...PROPS} onConfirm={onConfirm} onCancel={onCancel} />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete board' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Keep it' }), { key: 'Escape' });

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('does nothing more while the action runs', () => {
    const onConfirm = vi.fn();
    render(<ConfirmDialog {...PROPS} isBusy onConfirm={onConfirm} />);

    const button = screen.getByRole('button', { name: 'Deleting…' });
    fireEvent.click(button);

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('waits for its field, which takes the focus, before it confirms', () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog {...PROPS} isConfirmDisabled iconPath="M12 3 2 20h20L12 3z" onConfirm={onConfirm}>
        <label>
          Type DELETE to confirm
          <input data-autofocus="true" />
        </label>
      </ConfirmDialog>
    );

    const button = screen.getByRole('button', { name: 'Delete board' });
    fireEvent.click(button);

    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Type DELETE to confirm' }));
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.className).toContain('confirm-dialog-waiting');
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog', { name: PROPS.title }).querySelector('.modal-dialog-icon')).not.toBeNull();
  });

  it('fades its confirm button while it waits for its field, and nothing else', () => {
    applyStylesheets(STYLESHEET);
    const { rerender } = render(<ConfirmDialog {...PROPS} isDanger isConfirmDisabled />);

    expect(readOpacity('Delete board')).toBe(WAITING_OPACITY);
    expect(readOpacity('Keep it')).toBe(FULL_OPACITY);

    rerender(<ConfirmDialog {...PROPS} isDanger />);

    expect(readOpacity('Delete board')).toBe(FULL_OPACITY);
  });

  it('keeps its confirm button whole while the action runs', () => {
    applyStylesheets(STYLESHEET);
    render(<ConfirmDialog {...PROPS} isBusy />);

    expect(readOpacity('Deleting…')).toBe(FULL_OPACITY);
  });

  it('keeps its text while busy without a busy text', () => {
    render(<ConfirmDialog confirmText="Replace it" isBusy />);

    expect(screen.getByRole('button', { name: 'Replace it' })).toBeDefined();
  });

  it('reads out an error, and nothing without one', () => {
    const { rerender } = render(<ConfirmDialog {...PROPS} error="  " />);
    expect(screen.getByRole('alert').textContent).toBe('');

    rerender(<ConfirmDialog {...PROPS} error="Could not delete it." />);

    expect(screen.getByRole('alert').textContent).toBe('Could not delete it.');
  });

  it('renders and answers without props', () => {
    render(<ConfirmDialog />);

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('alertdialog')).toBeDefined();
  });
});
