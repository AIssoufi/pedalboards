// Dependencies
import {
  fireEvent, render, screen, waitFor
} from '@testing-library/react';

// Components
import DeleteAccount from '.';

// Services
import { MemberService } from '../../../services';

// Utils
import { RequestError } from '../../../helpers/request.helper';

const BOARDS = [
  { id: 'b1', isPublic: true }, { id: 'b2', isPublic: true }, { id: 'b3', isPublic: false }, { id: 'b4', isPublic: false }
];

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Opens the dialog of the deletion.
 *
 * @returns {HTMLInputElement} Its field.
 */
const openDialog = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
  return screen.getByRole('textbox', { name: 'Type DELETE to confirm' });
};

it('names what goes, and waits for the word before it deletes', async () => {
  vi.spyOn(MemberService, 'listBoards').mockResolvedValue(BOARDS);
  const deleteAccount = vi.spyOn(MemberService, 'deleteAccount');
  render(<DeleteAccount />);

  const field = openDialog();
  fireEvent.change(field, { target: { value: 'DEL' } });
  fireEvent.click(screen.getByRole('button', { name: 'Delete for good' }));

  const dialog = screen.getByRole('alertdialog', { name: 'Delete your account?' });
  await waitFor(() => expect(dialog.textContent).toContain('Your 4 pedalboards, including 2 public ones, and your favourites are erased at once.'));
  expect(document.activeElement).toBe(field);
  expect(screen.getByRole('button', { name: 'Delete for good' }).getAttribute('aria-disabled')).toBe('true');
  expect(deleteAccount).not.toHaveBeenCalled();
});

it('deletes the account once DELETE is typed', async () => {
  vi.spyOn(MemberService, 'listBoards').mockResolvedValue([]);
  vi.spyOn(MemberService, 'deleteAccount').mockResolvedValue(undefined);
  const onDeleted = vi.fn();
  render(<DeleteAccount onDeleted={onDeleted} />);

  fireEvent.change(openDialog(), { target: { value: 'DELETE' } });
  fireEvent.click(screen.getByRole('button', { name: 'Delete for good' }));

  expect(screen.getByRole('button', { name: 'Deleting…' })).toBeDefined();
  await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole('alertdialog')).toBeNull();
});

it('deletes it when Enter is pressed in the field', async () => {
  vi.spyOn(MemberService, 'listBoards').mockResolvedValue([]);
  const deleteAccount = vi.spyOn(MemberService, 'deleteAccount').mockResolvedValue(undefined);
  render(<DeleteAccount />);

  const field = openDialog();
  fireEvent.change(field, { target: { value: 'DELETE' } });
  fireEvent.submit(field);

  await waitFor(() => expect(deleteAccount).toHaveBeenCalledTimes(1));
});

it('tells at once why the account stays', async () => {
  vi.spyOn(MemberService, 'listBoards').mockRejectedValue(new RequestError({ message: 'offline' }));
  vi.spyOn(MemberService, 'deleteAccount').mockRejectedValue(new RequestError({ message: 'offline' }));
  render(<DeleteAccount />);

  fireEvent.change(openDialog(), { target: { value: 'DELETE' } });
  fireEvent.click(screen.getByRole('button', { name: 'Delete for good' }));

  await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Could not delete the account. Check your connection and try again.'));
  expect(screen.getByRole('alertdialog').textContent).toContain('Your pedalboards and your favourites are erased at once.');
});

it('keeps the account with Keep my account', () => {
  vi.spyOn(MemberService, 'listBoards').mockResolvedValue([]);
  render(<DeleteAccount />);

  openDialog();
  fireEvent.click(screen.getByRole('button', { name: 'Keep my account' }));

  expect(screen.queryByRole('alertdialog')).toBeNull();
});

it('gives the owner a note instead of the button', () => {
  render(<DeleteAccount isOwner />);

  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByText(/The account of the owner cannot be deleted/)).toBeDefined();
});
