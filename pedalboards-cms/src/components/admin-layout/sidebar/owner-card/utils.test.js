// Utils
import { readOwnerEmail, toInitials } from './utils';

describe('readOwnerEmail', () => {
  it('reads the email of the answer, trimmed', () => {
    expect(readOwnerEmail({ data: { email: ' ada@example.com ' } })).toBe('ada@example.com');
  });

  it.each([
    ['no answer', undefined],
    ['a null answer', null],
    ['an answer without data', { msg: 'signed-in owner' }],
    ['null data', { data: null }],
    ['an empty email', { data: { email: '' } }],
    ['an email of spaces', { data: { email: '   ' } }],
    ['an email that is not a text', { data: { email: 42 } }]
  ])('gives an empty text for %s', (title, answer) => {
    expect(readOwnerEmail(answer)).toBe('');
  });
});

describe('toInitials', () => {
  it.each([
    ['ada.lovelace@example.com', 'AL'],
    ['ada_byron-king.lovelace@example.com', 'AL'],
    ['owner@pedalboards.test', 'O'],
    ['owner of the local API', 'OA'],
    ['élodie.ândré@example.com', 'ÉÂ'],
    ['  ada  ', 'A'],
    ['x2@example.com', 'X'],
    ['42@example.com', '4']
  ])('gives the initials of %s', (identity, initials) => {
    expect(toInitials(identity)).toBe(initials);
  });

  it.each([
    ['no identity', undefined],
    ['null', null],
    ['an empty text', ''],
    ['spaces', '   '],
    ['a number', 42],
    ['an address without a name', '@example.com'],
    ['marks only', '...@example.com'],
    ['an emoji', '🎸@example.com']
  ])('gives an empty text for %s', (title, identity) => {
    expect(toInitials(identity)).toBe('');
  });
});
