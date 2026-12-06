import {
  buildSignInCallbacks, createCheckError, isEmailAddress, loadTurnstile, readSignInError,
  toRequestErrorMessage
} from './utils';
import { MESSAGES, TURNSTILE_SCRIPT_URL } from './constants';

describe('isEmailAddress', () => {
  it.each(['lea@example.com', ' lea.martin+boards@mail.example.fr ', 'é@exemple.fr'])('accepts %j', (value) => {
    expect(isEmailAddress(value)).toBe(true);
  });

  it.each([
    'lea.martin@', 'lea@example', '@example.com', 'lea martin@example.com', 'lea@@example.com', '',
    '   ', undefined, null, 42
  ])('refuses %j', (value) => {
    expect(isEmailAddress(value)).toBe(false);
  });
});

describe('buildSignInCallbacks', () => {
  it('goes back to the page, or to the sign-in page that goes back to it', () => {
    expect(buildSignInCallbacks('/board?chain=abgate')).toEqual({
      callbackURL: '/board?chain=abgate',
      errorCallbackURL: '/signin?next=%2Fboard%3Fchain%3Dabgate'
    });
  });

  it('goes back to a page of the admin by its full address', () => {
    expect(buildSignInCallbacks('https://admin.pedalboards.issoufi.fr/plugins')).toEqual({
      callbackURL: 'https://admin.pedalboards.issoufi.fr/plugins',
      errorCallbackURL: '/signin?next=https%3A%2F%2Fadmin.pedalboards.issoufi.fr%2Fplugins'
    });
  });
});

describe('readSignInError', () => {
  it.each(['INVALID_TOKEN', 'EXPIRED_TOKEN'])('says that the link of %s expired', (error) => {
    expect(readSignInError(error)).toBe(MESSAGES.LINK_EXPIRED);
  });

  it('tells a suspended member why and whom to write to', () => {
    expect(readSignInError('ACCOUNT_SUSPENDED')).toBe(MESSAGES.ACCOUNT_SUSPENDED);
    expect(MESSAGES.ACCOUNT_SUSPENDED).toBe('This account is suspended. To know why or to ask for it back, write to contact@issoufi.fr.');
  });

  it.each(['account_suspended', ' ACCOUNT_SUSPENDED', 'THIS_ACCOUNT_IS_SUSPENDED'])('reads %j as another failure', (error) => {
    expect(readSignInError(error)).toBe(MESSAGES.SIGN_IN_FAILED);
  });

  it.each(['access_denied', 'state_mismatch', 'please_restart_the_process'])('says that %s failed', (error) => {
    expect(readSignInError(error)).toBe(MESSAGES.SIGN_IN_FAILED);
  });

  it.each([null, undefined, '', '  ', 3])('gives no message for %j', (error) => {
    expect(readSignInError(error)).toBeNull();
  });
});

describe('toRequestErrorMessage', () => {
  it.each([
    [{ status: 400 }, MESSAGES.CHECK_FAILED],
    [{ status: 403 }, MESSAGES.CHECK_FAILED],
    [{ isCheckError: true }, MESSAGES.CHECK_FAILED],
    [{ status: 429 }, MESSAGES.TOO_MANY_LINKS],
    [{ status: 404 }, MESSAGES.UNAVAILABLE],
    [{ status: 503 }, MESSAGES.UNAVAILABLE],
    [{ status: 500 }, MESSAGES.NETWORK],
    [{}, MESSAGES.NETWORK],
    [undefined, MESSAGES.NETWORK],
    [new TypeError('Failed to fetch'), MESSAGES.NETWORK]
  ])('explains %j', (error, message) => {
    expect(toRequestErrorMessage(error)).toBe(message);
  });
});

describe('createCheckError', () => {
  it('marks the error as one of the check, which the page explains', () => {
    const error = createCheckError('No token');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('No token');
    expect(toRequestErrorMessage(error)).toBe(MESSAGES.CHECK_FAILED);
  });
});

describe('loadTurnstile', () => {
  const API = { render: vi.fn() };
  const findScripts = () => document.querySelectorAll(`script[src="${TURNSTILE_SCRIPT_URL}"]`);

  afterEach(() => {
    delete window.turnstile;
    findScripts().forEach(script => script.remove());
  });

  it('gives the API at once when the script already ran', async () => {
    window.turnstile = API;

    await expect(loadTurnstile()).resolves.toBe(API);
    expect(findScripts()).toHaveLength(0);
  });

  it('adds the script once, and gives the API to every caller once it loads', async () => {
    const first = loadTurnstile();
    const second = loadTurnstile();

    expect(findScripts()).toHaveLength(1);
    expect(findScripts()[0].async).toBe(true);
    window.turnstile = API;
    findScripts()[0].dispatchEvent(new Event('load'));
    await expect(first).resolves.toBe(API);
    await expect(second).resolves.toBe(API);
  });

  it('rejects with a check error when the script fails to load', async () => {
    const loading = loadTurnstile();

    findScripts()[0].dispatchEvent(new Event('error'));

    await expect(loading).rejects.toMatchObject({ isCheckError: true });
  });

  it('rejects with a check error when the script gives no API', async () => {
    const loading = loadTurnstile();

    findScripts()[0].dispatchEvent(new Event('load'));

    await expect(loading).rejects.toMatchObject({ isCheckError: true });
  });
});
