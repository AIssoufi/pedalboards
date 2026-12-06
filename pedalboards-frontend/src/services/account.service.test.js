import { jsonResponse } from '../test-utils/fetch';
import {
  getSession, linkSignInMethod, listSignInMethods, sendSignInLink, signOut, startSocialSignIn,
  unlinkSignInMethod
} from './account.service';

const CALLBACKS = { callbackURL: '/board', errorCallbackURL: '/signin?next=%2Fboard' };

/**
 * Answers the next fetch with a JSON body.
 *
 * @param {*} body - Body of the answer.
 */
const answerFetch = body => vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body }));

/**
 * Reads the URL and the parsed body of the last request.
 *
 * @returns {{ url: string, body: Object, headers: Object }} What the last fetch sent.
 */
const readLastRequest = () => {
  const [url, init] = window.fetch.mock.lastCall;
  return { url, body: JSON.parse(init.body), headers: init.headers };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('getSession', () => {
  it('reads the session on the origin of the site', async () => {
    answerFetch(null);

    await expect(getSession()).resolves.toBeNull();
    expect(window.fetch).toHaveBeenCalledWith('/api/auth/get-session', undefined);
  });
});

describe('startSocialSignIn', () => {
  it('posts the provider and the pages to come back to', async () => {
    answerFetch({ url: 'https://github.com/login/oauth/authorize?client_id=x', redirect: true });

    const answer = await startSocialSignIn({ provider: 'github', ...CALLBACKS });

    expect(answer.url).toContain('https://github.com/');
    expect(readLastRequest()).toMatchObject({
      url: '/api/auth/sign-in/social',
      body: { provider: 'github', ...CALLBACKS }
    });
  });
});

describe('sendSignInLink', () => {
  it('posts the address and sends the token of the check in its header', async () => {
    answerFetch({ status: true });

    await sendSignInLink({ email: 'lea@example.com', captchaToken: 'token', ...CALLBACKS });

    const { url, body, headers } = readLastRequest();
    expect(url).toBe('/api/auth/sign-in/magic-link');
    expect(body).toEqual({ email: 'lea@example.com', ...CALLBACKS });
    expect(headers['x-captcha-response']).toBe('token');
  });

  it.each([undefined, ''])('sends no check header without a token (%j)', async (captchaToken) => {
    answerFetch({ status: true });

    await sendSignInLink({ email: 'lea@example.com', captchaToken, ...CALLBACKS });

    expect(readLastRequest().headers).not.toHaveProperty('x-captcha-response');
  });
});

describe('signOut', () => {
  it('posts to the sign-out route', async () => {
    answerFetch({ success: true });

    await expect(signOut()).resolves.toEqual({ success: true });
    expect(readLastRequest()).toMatchObject({ url: '/api/auth/sign-out', body: {} });
  });
});

describe('the sign-in methods', () => {
  it('lists them', async () => {
    const methods = [{
      id: 'link-1', providerId: 'github', accountId: '4242', createdAt: '2026-12-01T10:00:00.000Z'
    }];
    answerFetch(methods);

    await expect(listSignInMethods()).resolves.toEqual(methods);
    expect(window.fetch).toHaveBeenCalledWith('/api/auth/list-accounts', undefined);
  });

  it('starts the link of a provider, with the pages to come back to', async () => {
    answerFetch({ url: 'https://accounts.google.com/o/oauth2/v2/auth?x=1', redirect: true });
    const callbacks = { callbackURL: '/me/settings', errorCallbackURL: '/me/settings' };

    const answer = await linkSignInMethod({ provider: 'google', ...callbacks });

    expect(answer.url).toContain('https://accounts.google.com/');
    expect(readLastRequest()).toMatchObject({ url: '/api/auth/link-social', body: { provider: 'google', ...callbacks } });
  });

  it('unlinks one by the id of its link', async () => {
    answerFetch({ status: true });

    await unlinkSignInMethod('link-1');

    expect(readLastRequest()).toMatchObject({ url: '/api/auth/unlink-account', body: { accountId: 'link-1' } });
  });
});
