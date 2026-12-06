// Utils
import {
  isProviderMethod, toFreshSignInMethod, toSendErrorMessage, toSignInAgainText
} from './utils';
import { createCheckError } from '../../../../utils/turnstile';

// Constants
import { MESSAGES } from './constants';

describe('toFreshSignInMethod', () => {
  it.each(['github', 'google', 'email'])('keeps the method %s', (method) => {
    expect(toFreshSignInMethod(method)).toBe(method);
  });

  it.each([
    ['a session opened before the API kept it', null],
    ['no method', undefined],
    ['a method that the site does not know', 'apple'],
    ['a method that is not a text', 3]
  ])('signs in again by email for %s', (description, method) => {
    expect(toFreshSignInMethod(method)).toBe('email');
  });
});

describe('isProviderMethod', () => {
  it.each([['github', true], ['google', true], ['email', false], [undefined, false]])('tells that %s leaves for a provider: %s', (method, expected) => {
    expect(isProviderMethod(method)).toBe(expected);
  });
});

describe('toSignInAgainText', () => {
  it('names the action at rest', () => {
    expect(toSignInAgainText({ isOpening: false, isSending: false, providerLabel: 'GitHub' })).toBe('Sign in again');
  });

  it('names the provider being opened', () => {
    expect(toSignInAgainText({ isOpening: true, isSending: false, providerLabel: 'Google' })).toBe('Opening Google…');
  });

  it('tells that the link is on its way', () => {
    expect(toSignInAgainText({ isOpening: false, isSending: true, providerLabel: '' })).toBe('Sending the link…');
  });
});

describe('toSendErrorMessage', () => {
  it('explains a Turnstile check that failed', () => {
    expect(toSendErrorMessage(createCheckError('No token'))).toBe(MESSAGES.CHECK_FAILED);
  });

  it('asks to wait after too many links', () => {
    expect(toSendErrorMessage({ status: 429 })).toBe(MESSAGES.TOO_MANY_LINKS);
  });

  it.each([['a refusal', { status: 403 }], ['no answer', { status: undefined }], ['no error', undefined]])('asks to try again after %s', (description, error) => {
    expect(toSendErrorMessage(error)).toBe(MESSAGES.SEND_FAILED);
  });
});
