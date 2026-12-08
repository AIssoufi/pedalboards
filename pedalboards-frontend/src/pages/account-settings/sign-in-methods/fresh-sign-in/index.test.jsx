// Dependencies
import {
  act, fireEvent, render, screen, waitFor
} from '@testing-library/react';

// Components
import FreshSignIn from '.';

// Services
import { AccountService } from '../../../../services';

// Utils
import { leaveForProvider } from '../../../../utils/provider-redirect';

vi.mock('../../../../utils/provider-redirect', async importOriginal => ({
  ...(await importOriginal()),
  leaveForProvider: vi.fn()
}));

const GITHUB_URL = 'https://github.com/login/oauth/authorize?client_id=x';

afterEach(() => {
  vi.restoreAllMocks();
  leaveForProvider.mockClear();
});

describe('FreshSignIn', () => {
  it('signs in again with GitHub when the session was opened with it', async () => {
    const start = vi.spyOn(AccountService, 'startSocialSignIn').mockResolvedValue({ url: GITHUB_URL, redirect: true });
    render(<FreshSignIn email="lea@example.com" signInMethod="github" />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in again' }));

    await waitFor(() => expect(leaveForProvider).toHaveBeenCalled());
    expect(start).toHaveBeenCalledWith(expect.objectContaining({ provider: 'github' }));
    expect(leaveForProvider).toHaveBeenCalledWith(GITHUB_URL);
    expect(screen.getByRole('button', { name: 'Opening GitHub…' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('reads out why the provider could not be opened', async () => {
    vi.spyOn(AccountService, 'startSocialSignIn').mockResolvedValue({});
    render(<FreshSignIn signInMethod="google" />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in again' }));

    await waitFor(() => expect(screen.getByRole('alert').textContent).not.toBe(''));
    expect(screen.getByRole('alert').textContent).toBe('Google could not be opened. Check your connection and try again.');
    expect(screen.getByRole('button', { name: 'Sign in again' })).toBeTruthy();
  });

  it.each([['the email link', 'email'], ['a session that the API does not know', null]])('sends a link for %s, then says so and takes the focus', async (description, signInMethod) => {
    const send = vi.spyOn(AccountService, 'sendSignInLink').mockResolvedValue({ status: true });
    render(<FreshSignIn email="lea@example.com" signInMethod={signInMethod} />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in again' }));

    await screen.findByText('Check your inbox');
    const sent = screen.getByText('Check your inbox').closest('p');
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ email: 'lea@example.com' }));
    expect(sent.textContent).toBe('Check your inbox We sent a sign-in link to lea@example.com. It works once, for 15 minutes.');
    // The answer arrives outside act: the effect that gives the focus may run after the text shows
    await waitFor(() => expect(document.activeElement).toBe(sent));
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('tells that the link is on its way', async () => {
    let answer;
    vi.spyOn(AccountService, 'sendSignInLink').mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    render(<FreshSignIn email="lea@example.com" signInMethod="email" />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in again' }));

    expect((await screen.findByRole('button', { name: 'Sending the link…' })).getAttribute('aria-disabled')).toBe('true');
    await act(async () => answer({ status: true }));
  });

  it('renders without props', () => {
    render(<FreshSignIn />);

    expect(screen.getByRole('button', { name: 'Sign in again' })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe('');
  });
});
