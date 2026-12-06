// Utils
import { toInitials } from '.';

describe('toInitials', () => {
  it.each([
    ['Léa Martin', 'LM'],
    ['Issoufi ADAM', 'IA'],
    ['  léa   de la Tour ', 'LD'],
    ['lea.martin', 'L'],
    ['élodie', 'É'],
    ['😀 Fan', '😀F']
  ])('gives the letters of %j', (name, initials) => {
    expect(toInitials(name)).toBe(initials);
  });

  it.each([undefined, null, '', '   ', 42])('gives a question mark for %j', (name) => {
    expect(toInitials(name)).toBe('?');
  });
});
