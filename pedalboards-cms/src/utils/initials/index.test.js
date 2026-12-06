// Utils
import { toInitials } from '.';

describe('toInitials', () => {
  it.each([
    ['ada.lovelace@example.com', 'AL'],
    ['ada_byron-king.lovelace@example.com', 'AL'],
    ['owner@pedalboards.test', 'O'],
    ['Léa Martin', 'LM'],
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
