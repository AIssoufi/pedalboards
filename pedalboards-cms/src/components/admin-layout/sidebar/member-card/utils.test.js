// Utils
import { readCardName, toInitials, toRoleText } from './utils';

describe('readCardName', () => {
  it.each([
    ['the display name, trimmed', { name: ' Léa Martin ', email: 'lea@example.com' }, 'Léa Martin'],
    ['the email without a display name', { name: '', email: 'lea@example.com' }, 'lea@example.com'],
    ['the email with a blank display name', { name: '   ', email: ' lea@example.com ' }, 'lea@example.com'],
    ['nothing without either', { name: '', email: '' }, ''],
    ['nothing for values that are not texts', { name: 42, email: null }, ''],
    ['nothing without a member', undefined, ''],
    ['nothing for a null member', null, '']
  ])('gives %s', (title, member, name) => {
    expect(readCardName(member)).toBe(name);
  });
});

describe('toRoleText', () => {
  it.each([['owner', 'Owner'], ['author', 'Plugin author'], ['member', 'Member']])('names the role %s', (role, text) => {
    expect(toRoleText(role)).toBe(text);
  });

  it.each([['an unknown role', 'admin'], ['no role', undefined], ['a property of objects', 'toString'], ['a number', 1]])(
    'gives an empty text for %s',
    (title, role) => {
      expect(toRoleText(role)).toBe('');
    }
  );
});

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
