// Dependencies
import { act, render } from '@testing-library/react';

// Hooks
import useSignIn from '.';

// Constants
import { MESSAGES } from '../../constants';

// Utils
import { jsonResponse } from '../../../../test-utils/fetch';
import { leaveForProvider } from '../../../../utils/provider-redirect';
import { createCheckError } from '../../../../utils/turnstile';

vi.mock('../../../../utils/provider-redirect', async importOriginal => ({
  ...(await importOriginal()),
  leaveForProvider: vi.fn()
}));

const GITHUB_URL = 'https://github.com/login/oauth/authorize?client_id=x';
const EXPECTED_CALLBACKS = {
  callbackURL: '/board?chain=abgate',
  errorCallbackURL: '/signin?next=%2Fboard%3Fchain%3Dabgate'
};

/**
 * Renders a page that uses the hook, and keeps what the hook gives.
 *
 * @param {Object} [params] - Parameters of the hook.
 * @returns {{ current: import('.').SignIn }} What the hook gave at the last render.
 */
const renderSignIn = (params) => {
  const result = { current: null };
  const Page = () => {
    result.current = useSignIn(params);
    return null;
  };
  render(<Page />);
  return result;
};

/**
 * Answers the fetches in turn.
 *
 * @param {...Object} answers - Parameters of `jsonResponse` for each answer.
 */
const answerFetches = (...answers) => {
  const spy = vi.spyOn(window, 'fetch');
  answers.forEach(answer => spy.mockResolvedValueOnce(jsonResponse(answer)));
};

/**
 * Reads the JSON body and the headers of a fetch.
 *
 * @param {number} [index] - Index of the fetch. @default 0
 */
const readFetch = (index = 0) => {
  const [url, init] = window.fetch.mock.calls[index];
  return { url, body: JSON.parse(init.body), headers: init.headers };
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('continueWith', () => {
  it('leaves for the provider, which sends the visitor back to the page', async () => {
    answerFetches({ body: { url: GITHUB_URL, redirect: true } });
    const result = renderSignIn({ nextPath: '/board?chain=abgate' });

    await act(() => result.current.continueWith('github'));

    expect(readFetch()).toMatchObject({
      url: '/api/auth/sign-in/social', body: { provider: 'github', ...EXPECTED_CALLBACKS }
    });
    expect(leaveForProvider).toHaveBeenCalledWith(GITHUB_URL);
    expect(result.current.error).toBeNull();
    expect(result.current).toMatchObject({ isBusy: false, pendingRequest: null });
  });

  it.each([
    ['an address that is not secure', { body: { url: 'javascript:alert(1)' } }],
    ['no address', { body: {} }],
    ['no body', { body: null }]
  ])('stays when the API gives %s', async (description, answer) => {
    answerFetches(answer);
    const result = renderSignIn();

    await act(() => result.current.continueWith('google'));

    expect(leaveForProvider).not.toHaveBeenCalled();
    expect(result.current.error).toBe(MESSAGES.NETWORK);
  });

  it('explains a provider that the API does not offer', async () => {
    answerFetches({ status: 404 });
    const result = renderSignIn();

    await act(() => result.current.continueWith('google'));

    expect(result.current.error).toBe(MESSAGES.UNAVAILABLE);
  });

  it('goes back to the catalogue without a page to go back to', async () => {
    answerFetches({ body: { url: GITHUB_URL } });
    const result = renderSignIn();

    await act(() => result.current.continueWith('github'));

    expect(readFetch().body).toMatchObject({ callbackURL: '/plugins', errorCallbackURL: '/signin?next=%2Fplugins' });
  });
});

describe('requestLink', () => {
  it('sends the link with the token of the check, then shows the address', async () => {
    answerFetches({ body: { status: true } });
    const getToken = vi.fn().mockResolvedValue('token-1');
    const result = renderSignIn({ nextPath: '/board?chain=abgate', getToken });

    await act(() => result.current.requestLink('  lea@example.com '));

    expect(readFetch()).toMatchObject({
      url: '/api/auth/sign-in/magic-link',
      body: { email: 'lea@example.com', ...EXPECTED_CALLBACKS },
      headers: { 'x-captcha-response': 'token-1' }
    });
    expect(result.current.sentTo).toBe('lea@example.com');
    expect(result.current.hasResent).toBe(false);
  });

  it('sends no token without a check', async () => {
    answerFetches({ body: { status: true } });
    const result = renderSignIn();

    await act(() => result.current.requestLink('lea@example.com'));

    expect(readFetch().headers['x-captcha-response']).toBeUndefined();
  });

  it.each([
    [429, MESSAGES.TOO_MANY_LINKS],
    [403, MESSAGES.CHECK_FAILED],
    [503, MESSAGES.UNAVAILABLE]
  ])('stays on the form when the API answers %i', async (status, message) => {
    answerFetches({ status });
    const result = renderSignIn();

    await act(() => result.current.requestLink('lea@example.com'));

    expect(result.current.sentTo).toBeNull();
    expect(result.current.error).toBe(message);
  });

  it('sends nothing when the check fails', async () => {
    vi.spyOn(window, 'fetch');
    const getToken = vi.fn().mockRejectedValue(createCheckError('No token'));
    const result = renderSignIn({ getToken });

    await act(() => result.current.requestLink('lea@example.com'));

    expect(window.fetch).not.toHaveBeenCalled();
    expect(result.current.error).toBe(MESSAGES.CHECK_FAILED);
  });

  it.each([['an empty address', '   '], ['no address', undefined]])('sends nothing with %s', async (description, email) => {
    vi.spyOn(window, 'fetch');
    const result = renderSignIn();

    await act(() => result.current.requestLink(email));

    expect(window.fetch).not.toHaveBeenCalled();
  });

  it('names the request that runs until it ends', async () => {
    let answer;
    vi.spyOn(window, 'fetch').mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    const result = renderSignIn();

    let request;
    act(() => {
      request = result.current.requestLink('lea@example.com');
    });
    await act(async () => {});

    expect(result.current).toMatchObject({ isBusy: true, pendingRequest: 'link' });
    await act(async () => {
      answer(jsonResponse({ body: { status: true } }));
      await request;
    });
    expect(result.current).toMatchObject({ isBusy: false, pendingRequest: null });
  });

  it('sends one link when asked twice before the first answer', async () => {
    answerFetches({ body: { status: true } });
    const result = renderSignIn();

    await act(() => Promise.all([
      result.current.requestLink('lea@example.com'),
      result.current.requestLink('lea@example.com')
    ]));

    expect(window.fetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an expired link', MESSAGES.LINK_EXPIRED],
    ['a suspended account', MESSAGES.ACCOUNT_SUSPENDED]
  ])('clears the message of %s that the page showed at first', async (description, message) => {
    answerFetches({ body: { status: true } });
    const result = renderSignIn({ initialError: message });
    expect(result.current.error).toBe(message);

    await act(() => result.current.requestLink('lea@example.com'));

    expect(result.current.error).toBeNull();
  });
});

describe('resendLink', () => {
  it('sends the link again to the same address, with a fresh token', async () => {
    answerFetches({ body: { status: true } }, { body: { status: true } });
    const getToken = vi.fn().mockResolvedValueOnce('token-1').mockResolvedValueOnce('token-2');
    const result = renderSignIn({ getToken });
    await act(() => result.current.requestLink('lea@example.com'));

    await act(() => result.current.resendLink());

    expect(readFetch(1)).toMatchObject({
      body: { email: 'lea@example.com' }, headers: { 'x-captcha-response': 'token-2' }
    });
    expect(result.current.hasResent).toBe(true);
  });

  it('says why when the link could not be sent again', async () => {
    answerFetches({ body: { status: true } }, { status: 429 });
    const result = renderSignIn();
    await act(() => result.current.requestLink('lea@example.com'));

    await act(() => result.current.resendLink());

    expect(result.current.hasResent).toBe(false);
    expect(result.current.sentTo).toBe('lea@example.com');
    expect(result.current.error).toBe(MESSAGES.TOO_MANY_LINKS);
  });

  it('sends nothing before a first link', async () => {
    vi.spyOn(window, 'fetch');
    const result = renderSignIn();

    await act(() => result.current.resendLink());

    expect(window.fetch).not.toHaveBeenCalled();
  });
});

describe('changeEmail', () => {
  it('goes back to the form, without the message', async () => {
    answerFetches({ body: { status: true } }, { status: 429 });
    const result = renderSignIn();
    await act(() => result.current.requestLink('lea@example.com'));
    await act(() => result.current.resendLink());

    act(() => result.current.changeEmail());

    expect(result.current).toMatchObject({ sentTo: null, hasResent: false, error: null });
  });
});
