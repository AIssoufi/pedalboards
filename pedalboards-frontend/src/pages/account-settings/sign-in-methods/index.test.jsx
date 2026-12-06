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
const GITHUB_URL = 'https://github.com/login/oauth/authorize?client_id=x';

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

it('names each connected account by its GitHub login or its Google address', () => {
  render(
    <SignInMethods
      email="lea@example.com"
      methods={[
        { ...GITHUB, providerLogin: 'leamartin' },
        { id: 'link-2', providerId: 'google', accountId: 'google-lea', providerLogin: 'lea.martin@example.com' }
      ]}
    />
  );

  expect(readRows()).toEqual([
    'GitHubConnected as @leamartinDisconnect',
    'GoogleConnected as lea.martin@example.comDisconnect',
    'Email linklea@example.comAlways on'
  ]);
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

it('tells at once why GitHub stays connected, and offers to sign in again with the method of the session', async () => {
  vi.spyOn(AccountService, 'unlinkSignInMethod').mockRejectedValue(new RequestError({ message: 'stale', status: 403 }));
  const start = vi.spyOn(AccountService, 'startSocialSignIn').mockResolvedValue({ url: GITHUB_URL, redirect: true });
  render(<SignInMethods email="lea@example.com" methods={[GITHUB]} signInMethod="google" />);

  expect(screen.queryByRole('button', { name: 'Sign in again' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Disconnect GitHub' }));

  const button = await screen.findByRole('button', { name: 'Sign in again' });
  expect(screen.getAllByRole('alert')[0].textContent).toBe('For your safety, disconnecting needs a recent sign-in.');
  fireEvent.click(button);
  await waitFor(() => expect(leaveForProvider).toHaveBeenCalledWith(GITHUB_URL));
  expect(start).toHaveBeenCalledWith({
    provider: 'google', callbackURL: '/me/settings#sign-in-methods', errorCallbackURL: '/me/settings?again=1#sign-in-methods'
  });
});

it('offers no new sign-in when disconnecting fails for another reason', async () => {
  vi.spyOn(AccountService, 'unlinkSignInMethod').mockRejectedValue(new RequestError({ message: 'down' }));
  render(<SignInMethods email="lea@example.com" methods={[GITHUB]} signInMethod="github" />);

  fireEvent.click(screen.getByRole('button', { name: 'Disconnect GitHub' }));

  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Could not disconnect'));
  expect(screen.queryByRole('button', { name: 'Sign in again' })).toBeNull();
});

it.each([
  ['a sign-in that did not go through', 'access_denied', 'The sign-in did not go through. Try again.'],
  ['a link that expired', 'EXPIRED_TOKEN', 'This sign-in link has expired or was already used. Try again.']
])('shows %s on the way back from signing in again, with the button', (description, code, message) => {
  render(<SignInMethods email="lea@example.com" methods={[GITHUB]} linkErrorCode={code} isSignInAgainReturn />);

  expect(screen.getAllByRole('alert')[0].textContent).toBe(message);
  expect(screen.getByRole('button', { name: 'Sign in again' })).toBeDefined();
});

it('takes the focus on the way back from signing in again', () => {
  render(<SignInMethods email="lea@example.com" methods={[GITHUB]} hasInitialFocus />);

  expect(document.activeElement).toBe(screen.getByRole('list'));
  expect(screen.queryByRole('button', { name: 'Sign in again' })).toBeNull();
});

it('leaves the focus where it is otherwise', () => {
  render(<SignInMethods email="lea@example.com" methods={[GITHUB]} />);

  expect(document.activeElement).toBe(document.body);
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
