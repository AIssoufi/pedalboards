// Dependencies
import { act, renderHook } from '@testing-library/react';

// Hooks
import useSignInMethods from '.';

// Services
import { AccountService } from '../../../../../services';

// Constants
import { MESSAGES } from '../../constants';

// Utils
import { RequestError } from '../../../../../helpers/request.helper';
import { leaveForProvider } from '../../../../../utils/provider-redirect';

vi.mock('../../../../../utils/provider-redirect', async importOriginal => ({
  ...(await importOriginal()),
  leaveForProvider: vi.fn()
}));

const GITHUB = { id: 'link-1', providerId: 'github', accountId: '4242' };
const GOOGLE = { id: 'link-2', providerId: 'google', accountId: '1717' };
const GITHUB_URL = 'https://github.com/login/oauth/authorize?client_id=x';

afterEach(() => {
  vi.restoreAllMocks();
  leaveForProvider.mockClear();
});

describe('useSignInMethods', () => {
  it('starts with the error of the last link', () => {
    const { result } = renderHook(() => useSignInMethods({ methods: [], initialError: 'That account already signs in…' }));

    expect(result.current).toMatchObject({ busy: null, error: 'That account already signs in…', message: '' });
  });

  it('leaves for the provider to link its account, then comes back to the settings', async () => {
    const link = vi.spyOn(AccountService, 'linkSignInMethod').mockResolvedValue({ url: GITHUB_URL, redirect: true });
    const { result } = renderHook(() => useSignInMethods({ methods: [], initialError: 'Old error' }));

    await act(() => result.current.connect('github'));

    expect(link).toHaveBeenCalledWith({ provider: 'github', callbackURL: '/me/settings', errorCallbackURL: '/me/settings' });
    expect(leaveForProvider).toHaveBeenCalledWith(GITHUB_URL);
    expect(result.current.error).toBe('');
  });

  it.each([
    ['the request fails', () => Promise.reject(new RequestError({ message: 'offline' }))],
    ['the API gives no secure address', () => Promise.resolve({ url: 'javascript:alert(1)' })]
  ])('tells that the provider could not be opened when %s', async (description, answer) => {
    vi.spyOn(AccountService, 'linkSignInMethod').mockImplementation(answer);
    const { result } = renderHook(() => useSignInMethods({ methods: [] }));

    await act(() => result.current.connect('google'));

    expect(leaveForProvider).not.toHaveBeenCalled();
    expect(result.current.error).toBe(`Google ${MESSAGES.CONNECT_FAILED_END}`);
    expect(result.current.busy).toBeNull();
  });

  it('unlinks an account, then gives the others and reads it out', async () => {
    const unlink = vi.spyOn(AccountService, 'unlinkSignInMethod').mockResolvedValue({ status: true });
    const onMethodsChange = vi.fn();
    const { result } = renderHook(() => useSignInMethods({ methods: [GITHUB, GOOGLE], onMethodsChange }));

    await act(() => result.current.disconnect(GITHUB));

    expect(unlink).toHaveBeenCalledWith('link-1');
    expect(onMethodsChange).toHaveBeenCalledWith([GOOGLE]);
    expect(result.current.message).toBe('GitHub disconnected.');
  });

  it.each([
    ['a session too old', 403, MESSAGES.STALE_SESSION, true],
    ['an account already gone', 400, MESSAGES.DISCONNECT_FAILED, false],
    ['no answer', undefined, MESSAGES.DISCONNECT_FAILED, false]
  ])('keeps the account and tells why for %s', async (description, status, message, needsFreshSignIn) => {
    vi.spyOn(AccountService, 'unlinkSignInMethod').mockRejectedValue(new RequestError({ message: 'refused', status }));
    const onMethodsChange = vi.fn();
    const { result } = renderHook(() => useSignInMethods({ methods: [GITHUB], onMethodsChange }));

    await act(() => result.current.disconnect(GITHUB));

    expect(onMethodsChange).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({
      error: message, needsFreshSignIn, message: '', busy: null
    });
  });

  it('starts with the button to sign in again on the way back from a failed sign-in', () => {
    const { result } = renderHook(() => useSignInMethods({
      methods: [GITHUB], initialError: MESSAGES.SIGN_IN_AGAIN_FAILED, initialNeedsFreshSignIn: true
    }));

    expect(result.current).toMatchObject({ error: MESSAGES.SIGN_IN_AGAIN_FAILED, needsFreshSignIn: true });
  });

  it('drops the button to sign in again with the next action', async () => {
    vi.spyOn(AccountService, 'unlinkSignInMethod')
      .mockRejectedValueOnce(new RequestError({ message: 'stale', status: 403 }))
      .mockResolvedValueOnce({ status: true });
    const { result } = renderHook(() => useSignInMethods({ methods: [GITHUB] }));

    await act(() => result.current.disconnect(GITHUB));
    expect(result.current.needsFreshSignIn).toBe(true);
    await act(() => result.current.disconnect(GITHUB));

    expect(result.current).toMatchObject({ error: '', needsFreshSignIn: false, message: 'GitHub disconnected.' });
  });

  it('marks the action that runs, and runs one at a time', async () => {
    let resolve;
    const unlink = vi.spyOn(AccountService, 'unlinkSignInMethod')
      .mockImplementation(() => new Promise((done) => { resolve = done; }));
    const link = vi.spyOn(AccountService, 'linkSignInMethod');
    const { result } = renderHook(() => useSignInMethods({ methods: [GITHUB] }));

    let running;
    act(() => {
      running = result.current.disconnect(GITHUB);
    });
    expect(result.current.busy).toEqual({ provider: 'github', action: 'disconnect' });
    await act(() => result.current.connect('google'));
    await act(async () => {
      resolve({ status: true });
      await running;
    });

    expect(unlink).toHaveBeenCalledTimes(1);
    expect(link).not.toHaveBeenCalled();
    expect(result.current.busy).toBeNull();
  });

  it('unlinks without a list of methods to update', async () => {
    vi.spyOn(AccountService, 'unlinkSignInMethod').mockResolvedValue({ status: true });
    const { result } = renderHook(() => useSignInMethods({ methods: undefined }));

    await act(() => result.current.disconnect(GOOGLE));

    expect(result.current.message).toBe('Google disconnected.');
  });
});
