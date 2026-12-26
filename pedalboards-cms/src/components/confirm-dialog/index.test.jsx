// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../test-utils';
import { applyStylesheets } from '../../test-utils/stylesheet';

// Components
import ConfirmDialog from '.';

const LEAVE_PROPS = {
  isOpen: true,
  title: 'Leave without saving?',
  description: 'Your changes to AutoFilter are lost.',
  cancelText: 'Stay',
  confirmText: 'Leave'
};

const STYLESHEET = 'components/confirm-dialog/style.scss';
const FULL_OPACITY = '1';

const readDialog = () => screen.getByRole('alertdialog');

describe('ConfirmDialog', () => {
  it('asks its question, named and described for screen readers', () => {
    render(<ConfirmDialog {...LEAVE_PROPS} />);

    expect(readDialog().hasAttribute('open')).toBe(true);
    expect(screen.getByRole('alertdialog', { name: 'Leave without saving?' })).toBeTruthy();
    expect(readDialog().getAttribute('aria-describedby'))
      .toBe(screen.getByText('Your changes to AutoFilter are lost.').id);
  });

  it('starts with the focus on the button that keeps things as they are', () => {
    render(<ConfirmDialog {...LEAVE_PROPS} />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Stay' }));
  });

  it('calls each callback with its button', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(<ConfirmDialog {...LEAVE_PROPS} onCancel={onCancel} onConfirm={onConfirm} />);

    fireEvent.click(screen.getByRole('button', { name: 'Stay' }));
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('cancels with Escape, and with the cancel event of the browser', () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...LEAVE_PROPS} onCancel={onCancel} />);

    fireEvent.keyDown(readDialog(), { key: 'Escape' });
    fireEvent(readDialog(), new window.Event('cancel', { cancelable: true }));
    fireEvent.keyDown(readDialog(), { key: 'Enter' });

    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('gives the focus back to the element that opened it once it closes', () => {
    const view = render(
      <>
        <button type="button">Delete AutoFilter</button>
        <ConfirmDialog {...LEAVE_PROPS} isOpen={false} />
      </>
    );
    const opener = screen.getByRole('button', { name: 'Delete AutoFilter' });
    opener.focus();

    view.rerender(
      <>
        <button type="button">Delete AutoFilter</button>
        <ConfirmDialog {...LEAVE_PROPS} />
      </>
    );

    expect(document.activeElement).not.toBe(opener);

    view.rerender(
      <>
        <button type="button">Delete AutoFilter</button>
        <ConfirmDialog {...LEAVE_PROPS} isOpen={false} />
      </>
    );

    expect(document.activeElement).toBe(opener);
  });

  it('draws the confirm button in red for an action that cannot be undone', () => {
    render(<ConfirmDialog {...LEAVE_PROPS} confirmText="Delete plugin" tone="danger" />);

    expect(screen.getByRole('button', { name: 'Delete plugin' }).dataset.tone).toBe('danger');
  });

  it('ignores both buttons and Escape while the confirmed action runs, keeping the focus', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(<ConfirmDialog {...LEAVE_PROPS} isBusy onCancel={onCancel} onConfirm={onConfirm} />);
    const buttons = screen.getAllByRole('button');

    buttons.forEach(button => fireEvent.click(button));
    fireEvent.keyDown(readDialog(), { key: 'Escape' });

    expect(buttons.map(button => button.getAttribute('aria-disabled'))).toEqual(['true', 'true']);
    expect(buttons.some(button => button.disabled)).toBe(false);
    expect(onCancel).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('shows the given picture beside the question', () => {
    render(<ConfirmDialog {...LEAVE_PROPS} media={<img src="pedal.png" alt="" />} />);

    expect(document.querySelector('.confirm-dialog-media img')).not.toBeNull();
  });

  it.each([false, undefined, 'yes'])('renders nothing while isOpen is %p', isOpen => {
    const { container } = render(<ConfirmDialog {...LEAVE_PROPS} isOpen={isOpen} />);

    expect(container.innerHTML).toBe('');
  });

  it('ignores the buttons and Escape without callbacks', () => {
    render(<ConfirmDialog isOpen onCancel="cancel" />);

    expect(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
      fireEvent.keyDown(readDialog(), { key: 'Escape' });
    }).not.toThrow();
  });

  it('renders nothing without props', () => {
    const { container } = render(<ConfirmDialog />);

    expect(container.innerHTML).toBe('');
  });
});

describe('ConfirmDialog with an error', () => {
  it('tells why the confirmed action failed, at once', () => {
    render(<ConfirmDialog {...LEAVE_PROPS} error="plugin not found" />);

    expect(screen.getByRole('alert').textContent).toBe('plugin not found');
  });

  it.each(['', 404, undefined])('shows no error for %p', error => {
    render(<ConfirmDialog {...LEAVE_PROPS} error={error} />);

    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('ConfirmDialog with a field', () => {
  const SUSPEND_PROPS = {
    isOpen: true,
    title: 'Suspend Léa?',
    description: 'They get an email with your reason.',
    confirmText: 'Suspend',
    busyText: 'Suspending…'
  };

  /**
   * Renders the dialog with a reason field marked to take the focus.
   *
   * @param {Object} [props] - Props of the dialog.
   */
  const renderWithField = (props = {}) => render(
    <ConfirmDialog {...SUSPEND_PROPS} {...props}>
      <label htmlFor="reason">Reason</label>
      <textarea id="reason" data-autofocus="true" />
    </ConfirmDialog>
  );

  it('shows its content between the question and the buttons, and focuses the field', () => {
    renderWithField();

    const field = screen.getByRole('textbox', { name: 'Reason' });

    expect(readDialog().contains(field)).toBe(true);
    expect(document.activeElement).toBe(field);
  });

  it('keeps the focus on the cancel button without a field to fill', () => {
    render(<ConfirmDialog {...SUSPEND_PROPS}><p>No field here.</p></ConfirmDialog>);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
  });

  it('waits for its field: the confirm button does nothing until then', () => {
    const onConfirm = vi.fn();
    renderWithField({ isConfirmDisabled: true, onConfirm });

    const confirm = screen.getByRole('button', { name: 'Suspend' });
    fireEvent.click(confirm);

    expect(onConfirm).not.toHaveBeenCalled();
    expect(confirm.getAttribute('aria-disabled')).toBe('true');
    expect(confirm.dataset.waiting).toBe('true');
  });

  it('confirms once the field is filled', () => {
    const onConfirm = vi.fn();
    renderWithField({ onConfirm });

    fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('names the running action on its confirm button', () => {
    renderWithField({ isBusy: true });

    expect(screen.getByRole('button', { name: 'Suspending…' }).getAttribute('aria-disabled')).toBe('true');
  });

  it.each(['', undefined])('keeps the confirm text while busy without a busy text (%p)', (busyText) => {
    renderWithField({ isBusy: true, busyText });

    expect(screen.getByRole('button', { name: 'Suspend' })).toBeDefined();
  });

  it('rounds its corners as the dialogs of the site', () => {
    applyStylesheets(STYLESHEET);
    renderWithField();

    expect(getComputedStyle(readDialog()).borderRadius).toBe('20px');
  });

  it('fades its confirm button while it waits for the field, and nothing else', () => {
    applyStylesheets(STYLESHEET);
    renderWithField({ isConfirmDisabled: true });

    const confirm = getComputedStyle(screen.getByRole('button', { name: 'Suspend' }));
    const cancel = getComputedStyle(screen.getByRole('button', { name: 'Cancel' }));

    expect(confirm.opacity).toBe('0.4');
    expect(confirm.cursor).toBe('not-allowed');
    expect(cancel.opacity).toBe(FULL_OPACITY);
  });

  // The field may be emptied while the action runs: the button still tells of the action
  it.each([false, true])(
    'keeps the look of its buttons while the action runs, with a waiting cursor (field to fill: %p)',
    isConfirmDisabled => {
      applyStylesheets(STYLESHEET);
      renderWithField({ isBusy: true, isConfirmDisabled });

      ['Cancel', 'Suspending…'].forEach(name => {
        const { opacity, cursor } = getComputedStyle(screen.getByRole('button', { name }));

        expect({ name, opacity, cursor }).toEqual({ name, opacity: FULL_OPACITY, cursor: 'wait' });
      });
    }
  );
});
