import { readAvatarName, toSaveErrorMessage } from './utils';
import { MESSAGES } from './constants';

describe('toSaveErrorMessage', () => {
  it('tells that the API refused the name', () => {
    expect(toSaveErrorMessage({ status: 400 })).toBe(MESSAGES.NAME_REFUSED);
  });

  it.each([
    ['a failed network', {}],
    ['a server error', { status: 500 }],
    ['an ended session', { status: 401 }],
    ['no error', undefined],
    ['a null error', null]
  ])('asks to try again after %s', (description, error) => {
    expect(toSaveErrorMessage(error)).toBe(MESSAGES.SAVE_FAILED);
  });
});

describe('readAvatarName', () => {
  it('gives the typed name without its surrounding spaces', () => {
    expect(readAvatarName({ name: ' Léa Martin ', email: 'lea@example.com' })).toBe('Léa Martin');
  });

  it.each([['', 'lea'], ['   ', 'lea'], [undefined, 'lea'], [42, 'lea']])('gives the start of the address for the name %j', (name, expected) => {
    expect(readAvatarName({ name, email: 'lea@example.com' })).toBe(expected);
  });

  it.each([undefined, null, 42])('gives an empty name without an address (%j)', (email) => {
    expect(readAvatarName({ name: '', email })).toBe('');
  });
});
