// Dependencies
import {
  fireEvent, render, screen, waitFor
} from '@testing-library/react';

// Components
import ProfileForm from '.';

// Services
import { MemberService } from '../../../services';

// Utils
import { RequestError } from '../../../helpers/request.helper';

const PROFILE = {
  id: 'u1', email: 'lea@example.com', name: 'Léa Martin', image: null, role: 'member'
};

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Reads the field of the display name.
 *
 * @returns {HTMLInputElement} The field.
 */
const getField = () => screen.getByRole('textbox', { name: 'Display name' });

it('shows the name of the member and the initials of their avatar', () => {
  const { container } = render(<ProfileForm profile={PROFILE} />);

  expect(getField().value).toBe('Léa Martin');
  expect(container.querySelector('.profile-form-avatar').textContent).toBe('LM');
  expect(getField().getAttribute('aria-describedby')).toBe(screen.getByText('Your email is never shown to others.').id);
});

it('shows the initials of the address while the name is blank', () => {
  const { container } = render(<ProfileForm profile={{ ...PROFILE, name: '' }} />);

  expect(getField().value).toBe('');
  expect(container.querySelector('.profile-form-avatar').textContent).toBe('L');
});

it('saves the name, then reads out that it is saved', async () => {
  vi.spyOn(MemberService, 'updateDisplayName').mockResolvedValue({ ...PROFILE, name: 'Léa M.' });
  const onSaved = vi.fn();
  render(<ProfileForm profile={PROFILE} onSaved={onSaved} />);

  fireEvent.change(getField(), { target: { value: 'Léa M.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(screen.getByRole('button', { name: 'Saving…' }).getAttribute('aria-disabled')).toBe('true');
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Saved'));
  expect(onSaved).toHaveBeenCalledWith({ ...PROFILE, name: 'Léa M.' });
});

it('tells at once why a name was not saved, and marks the field', async () => {
  vi.spyOn(MemberService, 'updateDisplayName').mockRejectedValue(new RequestError({ message: 'refused', status: 400 }));
  render(<ProfileForm profile={PROFILE} />);

  fireEvent.submit(getField());

  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('This name cannot be used'));
  expect(getField().getAttribute('aria-invalid')).toBe('true');
  expect(getField().getAttribute('aria-describedby')).toContain(screen.getByRole('alert').id);
  expect(screen.getByRole('status').textContent).toBe('');
});

it('refuses a blank name', () => {
  const updateDisplayName = vi.spyOn(MemberService, 'updateDisplayName');
  render(<ProfileForm profile={PROFILE} />);

  fireEvent.change(getField(), { target: { value: '   ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(screen.getByRole('alert').textContent).toBe('Enter a display name.');
  expect(updateDisplayName).not.toHaveBeenCalled();
});

it('takes 50 characters at most', () => {
  render(<ProfileForm profile={PROFILE} />);

  expect(getField().getAttribute('maxLength')).toBe('50');
});

it('renders an empty form without a profile', () => {
  const { container } = render(<ProfileForm />);

  expect(getField().value).toBe('');
  expect(container.querySelector('.profile-form-avatar').textContent).not.toBe('');
});
