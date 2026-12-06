import {
  findMethod, isStaleSessionError, readLinkError, readReturnError, toButtonText, toDisconnectErrorMessage,
  toMethodDetail, toProviderLabel
} from './utils';
import { LINK_ERRORS, MESSAGES } from './constants';

const GITHUB = { id: 'link-1', providerId: 'github', accountId: '4242' };

describe('findMethod', () => {
  it('finds the account of a provider', () => {
    expect(findMethod({ methods: [null, GITHUB], provider: 'github' })).toBe(GITHUB);
  });

  it.each([
    ['another provider', [GITHUB], 'google'],
    ['no method', [], 'github'],
    ['a list that is not one', { 0: GITHUB }, 'github'],
    ['no list', undefined, 'github']
  ])('gives null for %s', (description, methods, provider) => {
    expect(findMethod({ methods, provider })).toBeNull();
  });
});

describe('toMethodDetail', () => {
  it('names a GitHub account by its login', () => {
    expect(toMethodDetail({ providerId: 'github', providerLogin: 'leamartin' })).toBe('Connected as @leamartin');
  });

  it('names a Google account by its address', () => {
    expect(toMethodDetail({ providerId: 'google', providerLogin: 'lea.martin@example.com' }))
      .toBe('Connected as lea.martin@example.com');
  });

  it('trims the name of the account', () => {
    expect(toMethodDetail({ providerId: 'github', providerLogin: ' leamartin ' })).toBe('Connected as @leamartin');
  });

  it('names an account of another provider without the @', () => {
    expect(toMethodDetail({ providerId: 'gitlab', providerLogin: 'lea' })).toBe('Connected as lea');
  });

  it.each([
    ['without a name', { providerId: 'github' }],
    ['with a null name', { providerId: 'github', providerLogin: null }],
    ['with a blank name', { providerId: 'google', providerLogin: '  ' }],
    ['with a name that is not a text', { providerId: 'github', providerLogin: 4242 }]
  ])('says "Connected" alone for an account %s', (label, method) => {
    expect(toMethodDetail(method)).toBe('Connected');
  });

  it.each([null, undefined])('says "Not connected" without an account (%s)', (method) => {
    expect(toMethodDetail(method)).toBe('Not connected');
  });
});

describe('readLinkError', () => {
  it.each(Object.entries(LINK_ERRORS))('names the error %s', (code, message) => {
    expect(readLinkError(code)).toBe(message);
  });

  it.each(['unable_to_link_account', 'toString', 'unknown'])('reads %j as a failed link', (code) => {
    expect(readLinkError(code)).toBe(MESSAGES.LINK_FAILED);
  });

  it.each([null, undefined, '', '  ', 42])('gives no message for %j', (code) => {
    expect(readLinkError(code)).toBe('');
  });
});

describe('readReturnError', () => {
  it('reads the code of a link as before', () => {
    expect(readReturnError({ code: 'email_does_not_match', isSignInAgain: false })).toBe(LINK_ERRORS.email_does_not_match);
  });

  it.each(['INVALID_TOKEN', 'EXPIRED_TOKEN'])('reads %s as a sign-in link that did not work', (code) => {
    expect(readReturnError({ code, isSignInAgain: true })).toBe(MESSAGES.SIGN_IN_AGAIN_LINK_EXPIRED);
  });

  it.each(['access_denied', 'ACCOUNT_SUSPENDED', 'toString'])('reads %s as a sign-in that did not go through', (code) => {
    expect(readReturnError({ code, isSignInAgain: true })).toBe(MESSAGES.SIGN_IN_AGAIN_FAILED);
  });

  it.each([null, undefined, '', '  ', 42])('gives no message for %j', (code) => {
    expect(readReturnError({ code, isSignInAgain: true })).toBe('');
    expect(readReturnError({ code, isSignInAgain: false })).toBe('');
  });
});

describe('isStaleSessionError', () => {
  it.each([[{ status: 403 }, true], [{ status: 401 }, false], [{}, false], [undefined, false]])('tells %j: %s', (error, expected) => {
    expect(isStaleSessionError(error)).toBe(expected);
  });
});

describe('toDisconnectErrorMessage', () => {
  it('asks to sign in again when the session is too old', () => {
    expect(toDisconnectErrorMessage({ status: 403 })).toBe(MESSAGES.STALE_SESSION);
  });

  it.each([[{ status: 400 }], [{}], [undefined], [null]])('asks to try again after %j', (error) => {
    expect(toDisconnectErrorMessage(error)).toBe(MESSAGES.DISCONNECT_FAILED);
  });
});

describe('toProviderLabel', () => {
  it.each([['github', 'GitHub'], ['google', 'Google']])('names %s', (provider, label) => {
    expect(toProviderLabel(provider)).toBe(label);
  });

  it.each(['apple', '', undefined, null])('names %j as the account', (provider) => {
    expect(toProviderLabel(provider)).toBe('The account');
  });
});

describe('toButtonText', () => {
  const ROW = { provider: 'github', label: 'GitHub' };

  it.each([
    [false, 'Connect'],
    [true, 'Disconnect']
  ])('gives the action of a row at rest, linked: %s', (isLinked, text) => {
    expect(toButtonText({ busy: null, ...ROW, isLinked })).toBe(text);
  });

  it('keeps the action of a row while another one runs', () => {
    expect(toButtonText({ busy: { provider: 'google', action: 'connect' }, ...ROW, isLinked: true })).toBe('Disconnect');
  });

  it.each([
    ['connect', false, 'Opening GitHub…'],
    ['disconnect', true, 'Disconnecting…']
  ])('tells what runs in its row: %s', (action, isLinked, text) => {
    expect(toButtonText({ busy: { provider: 'github', action }, ...ROW, isLinked })).toBe(text);
  });
});
