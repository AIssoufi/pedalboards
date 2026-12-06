import { readAvatarName } from './utils';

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
