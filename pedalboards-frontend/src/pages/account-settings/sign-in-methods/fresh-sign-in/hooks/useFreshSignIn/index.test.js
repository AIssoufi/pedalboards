// Dependencies
import { act, renderHook } from '@testing-library/react';

// Hooks
import useFreshSignIn from '.';

// Services
import { AccountService } from '../../../../../../services';

// Constants
import { MESSAGES } from '../../constants';

// Utils
import { RequestError } from '../../../../../../helpers/request.helper';
import { leaveForProvider } from '../../../../../../utils/provider-redirect';
import { createCheckError } from '../../../../../../utils/turnstile';

vi.mock('../../../../../../utils/provider-redirect', async importOriginal => ({
  ...(await importOriginal()),
  leaveForProvider: vi.fn()
}));

const GITHUB_URL = 'https://github.com/login/oauth/authorize?client_id=x';
const CALLBACKS = {
  callbackURL: '/me/settings#sign-in-methods',
  errorCallbackURL: '/me/settings?again=1#sign-in-methods'
};

afterEach(() => {
  vi.restoreAllMocks();
  leaveForProvider.mockClear();
});

describe('useFreshSignIn', () => {
  it('starts at rest', () => {
    const { result } = renderHook(() => useFreshSignIn({ method: 'github' }));

    expect(result.current).toMatchObject({ status: 'idle', error: '' });
  });

  it.each(['github', 'google'])('leaves for %s, which comes back to Sign-in methods', async (method) => {
    const start = vi.spyOn(AccountService, 'startSocialSignIn').mockResolvedValue({ url: GITHUB_URL, redirect: true });
    const { result } = renderHook(() => useFreshSignIn({ method, providerLabel: 'GitHub' }));

    await act(() => result.current.signInAgain());

    expect(start).toHaveBeenCalledWith({ provider: method, ...CALLBACKS });
    expect(leaveForProvider).toHaveBeenCalledWith(GITHUB_URL);
    expect(result.current.status).toBe('opening');
  });

  it.each([
    ['a request that fails', () => Promise.reject(new RequestError({ status: 500 }))],
    ['an answer without an address', () => Promise.resolve({})],
    ['an address that is not one of a provider', () => Promise.resolve({ url: 'javascript:alert(1)' })]
  ])('stays with a message after %s', async (description, answer) => {
    vi.spyOn(AccountService, 'startSocialSignIn').mockImplementation(answer);
    const { result } = renderHook(() => useFreshSignIn({ method: 'google', providerLabel: 'Google' }));

    await act(() => result.current.signInAgain());

    expect(leaveForProvider).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ status: 'idle', error: `Google ${MESSAGES.OPEN_FAILED_END}` });
  });

  it('sends a link to the address of the account, after the check, then says so', async () => {
    const send = vi.spyOn(AccountService, 'sendSignInLink').mockResolvedValue({ status: true });
    const getToken = vi.fn().mockResolvedValue('token-1');
    const { result } = renderHook(() => useFreshSignIn({ method: 'email', email: 'lea@example.com', getToken }));

    await act(() => result.current.signInAgain());

    expect(send).toHaveBeenCalledWith({ email: 'lea@example.com', captchaToken: 'token-1', ...CALLBACKS });
    expect(result.current).toMatchObject({ status: 'sent', error: '' });
  });

  it('sends the link without a check when the page runs none', async () => {
    const send = vi.spyOn(AccountService, 'sendSignInLink').mockResolvedValue({ status: true });
    const { result } = renderHook(() => useFreshSignIn({ method: 'email', email: 'lea@example.com' }));

    await act(() => result.current.signInAgain());

    expect(send).toHaveBeenCalledWith({ email: 'lea@example.com', captchaToken: undefined, ...CALLBACKS });
  });

  it.each([
    ['a check that fails', { getToken: () => Promise.reject(createCheckError('No token')) }, MESSAGES.CHECK_FAILED],
    ['too many links', { answer: () => Promise.reject(new RequestError({ status: 429 })) }, MESSAGES.TOO_MANY_LINKS],
    ['no answer', { answer: () => Promise.reject(new RequestError({})) }, MESSAGES.SEND_FAILED]
  ])('stays with a message after %s', async (description, { getToken, answer = () => Promise.resolve({}) }, message) => {
    vi.spyOn(AccountService, 'sendSignInLink').mockImplementation(answer);
    const { result } = renderHook(() => useFreshSignIn({ method: 'email', email: 'lea@example.com', getToken }));

    await act(() => result.current.signInAgain());

    expect(result.current).toMatchObject({ status: 'idle', error: message });
  });

  it('starts one sign-in at a time', async () => {
    let answer;
    const send = vi.spyOn(AccountService, 'sendSignInLink').mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    const { result } = renderHook(() => useFreshSignIn({ method: 'email', email: 'lea@example.com' }));

    let first;
    act(() => { first = result.current.signInAgain(); });
    await act(() => result.current.signInAgain());
    await act(async () => {
      answer({ status: true });
      await first;
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('sent');
  });
});
