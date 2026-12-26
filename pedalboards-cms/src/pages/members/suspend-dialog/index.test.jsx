// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';
import { applyPhoneStylesheets, applyStylesheets } from '../../../test-utils/stylesheet';

// Components
import SuspendDialog from '.';

const FIELD_NAME = 'Reason, sent to the member';
const STYLESHEETS = ['index.scss', 'pages/members/suspend-dialog/style.scss'];

describe('SuspendDialog', () => {
  it('asks to suspend the member, says what it does, and focuses the reason', () => {
    render(<SuspendDialog isOpen name="Léa Martin" />);

    const dialog = screen.getByRole('alertdialog', { name: 'Suspend Léa Martin?' });
    const field = screen.getByRole('textbox', { name: FIELD_NAME });

    expect(dialog.textContent).toContain('They are signed out and can no longer sign in');
    expect(dialog.textContent).toContain('They get an email with your reason and the address to appeal.');
    expect(document.activeElement).toBe(field);
    expect(field.required).toBe(true);
    expect(field.maxLength).toBe(500);
  });

  it('draws its button in red, waiting for a reason', () => {
    const onConfirm = vi.fn();
    render(<SuspendDialog isOpen name="Léa Martin" onConfirm={onConfirm} />);

    const confirm = screen.getByRole('button', { name: 'Suspend' });
    fireEvent.click(confirm);

    expect(confirm.dataset.tone).toBe('danger');
    expect(confirm.getAttribute('aria-disabled')).toBe('true');
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it.each(['', '   ', '\n'])('keeps waiting for a blank reason (%j)', (reason) => {
    render(<SuspendDialog isOpen name="Léa Martin" reason={reason} />);

    expect(screen.getByRole('button', { name: 'Suspend' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('suspends once a reason is typed, and gives what the owner types', () => {
    const onConfirm = vi.fn();
    const onReasonChange = vi.fn();
    render(<SuspendDialog isOpen name="Léa Martin" reason="Spam." onConfirm={onConfirm} onReasonChange={onReasonChange} />);

    fireEvent.change(screen.getByRole('textbox', { name: FIELD_NAME }), { target: { value: 'Spam again.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));

    expect(onReasonChange).toHaveBeenCalledWith('Spam again.');
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('names the running suspension, and tells why it failed', () => {
    render(<SuspendDialog isOpen name="Léa Martin" reason="Spam." isBusy error="member not found" />);

    expect(screen.getByRole('button', { name: 'Suspending…' })).toBeDefined();
    expect(screen.getByRole('alert').textContent).toBe('member not found');
  });

  it('cancels', () => {
    const onCancel = vi.fn();
    render(<SuspendDialog isOpen name="Léa Martin" onCancel={onCancel} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('takes no callback and a reason that is not a text without failing', () => {
    render(<SuspendDialog isOpen reason={42} />);

    fireEvent.change(screen.getByRole('textbox', { name: FIELD_NAME }), { target: { value: 'Spam.' } });

    expect(screen.getByRole('alertdialog', { name: 'Suspend this member?' })).toBeDefined();
    expect(screen.getByRole('textbox', { name: FIELD_NAME }).value).toBe('');
  });

  it('renders nothing while closed', () => {
    const { container } = render(<SuspendDialog name="Léa Martin" />);

    expect(container.innerHTML).toBe('');
  });

  it.each([
    { screenName: 'a computer', applyStyles: applyStylesheets, fontSize: '14px' },
    { screenName: 'a phone', applyStyles: applyPhoneStylesheets, fontSize: '16px' }
  ])('writes the reason in $fontSize on $screenName', ({ applyStyles, fontSize }) => {
    applyStyles(...STYLESHEETS);
    render(<SuspendDialog isOpen />);

    expect(getComputedStyle(screen.getByRole('textbox', { name: FIELD_NAME })).fontSize).toBe(fontSize);
  });
});
