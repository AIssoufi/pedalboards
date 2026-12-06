// Utils
import { readCardName } from './utils';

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
