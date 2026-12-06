// Dependencies
import {
  fireEvent, render, screen, waitFor, within
} from '@testing-library/react';

// Components
import SignInMethods from '.';

// Services
import { AccountService } from '../../../services';

// Utils
import { RequestError } from '../../../helpers/request.helper';
import { leaveForProvider } from '../../../utils/provider-redirect';

vi.mock('../../../utils/provider-redirect', async importOriginal => ({
  ...(await importOriginal()),
  leaveForProvider: vi.fn()
}));

const GITHUB = { id: 'link-1', providerId: 'github', accountId: '4242' };

afterEach(() => {
  vi.restoreAllMocks();
  leaveForProvider.mockClear();
});

/**
 * Reads the rows of the list, as their texts.
 *
 * @returns {string[]} The text of each row.
 */
const readRows = () => screen.getAllByRole('listitem').map(row => row.textContent);

it('shows GitHub connected, Google not, and the email link always on', () => {
  render(<SignInMethods email="lea@example.com" methods={[GITHUB]} />);

  expect(readRows()).toEqual([
    'GitHubConnectedDisconnect',
    'GoogleNot connectedConnect',
    'Email linklea@example.comAlways on'
  ]);
  expect(screen.getByRole('button', { name: 'Disconnect GitHub' })).toBeDefined();
  expect(screen.getByRole('button', { name: 'Connect Google' })).toBeDefined();
});

it('leaves for Google to connect it', async () => {
  vi.spyOn(AccountService, 'linkSignInMethod').mockResolvedValue({ url: 'https://accounts.google.com/o/oauth2/v2/auth' });
  render(<SignInMethods email="lea@example.com" methods={[GITHUB]} />);

  fireEvent.click(screen.getByRole('button', { name: 'Connect Google' }));

  expect(screen.getByRole('button', { name: 'Opening Google…' }).getAttribute('aria-disabled')).toBe('true');
  expect(screen.getByRole('button', { name: 'Disconnect GitHub' }).getAttribute('aria-disabled')).toBe('true');
  await waitFor(() => expect(leaveForProvider).toHaveBeenCalledWith('https://accounts.google.com/o/oauth2/v2/auth'));
});

it('disconnects GitHub, then reads it out and gives the methods left', async () => {
  vi.spyOn(AccountService, 'unlinkSignInMethod').mockResolvedValue({ status: true });
  const onMethodsChange = vi.fn();
  render(<SignInMethods email="lea@example.com" methods={[GITHUB]} onMethodsChange={onMethodsChange} />);

  fireEvent.click(screen.getByRole('button', { name: 'Disconnect GitHub' }));

  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('GitHub disconnected.'));
  expect(onMethodsChange).toHaveBeenCalledWith([]);
});

it('tells at once why GitHub stays connected', async () => {
  vi.spyOn(AccountService, 'unlinkSignInMethod').mockRejectedValue(new RequestError({ message: 'stale', status: 403 }));
  render(<SignInMethods email="lea@example.com" methods={[GITHUB]} />);

  fireEvent.click(screen.getByRole('button', { name: 'Disconnect GitHub' }));

  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('needs a recent sign-in'));
});

it('shows why the last link failed', () => {
  render(<SignInMethods email="lea@example.com" linkErrorCode="account_already_linked_to_different_user" />);

  expect(screen.getByRole('alert').textContent).toBe('That account already signs in to another Pedalboards account.');
});

it('shows every provider not connected without props', () => {
  render(<SignInMethods />);

  const [github, google, email] = screen.getAllByRole('listitem');

  expect(within(github).getByRole('button', { name: 'Connect GitHub' })).toBeDefined();
  expect(within(google).getByRole('button', { name: 'Connect Google' })).toBeDefined();
  expect(email.textContent).toBe('Email linkAlways on');
});
