// Utils
import { toCharacterCount } from './utils';

describe('toCharacterCount', () => {
  it.each([
    ['', '0 characters'],
    ['a', '1 character'],
    ['Overdrive', '9 characters'],
    ['x'.repeat(1200), '1,200 characters']
  ])('counts %p', (text, expected) => {
    expect(toCharacterCount(text)).toBe(expected);
  });

  it('counts an emoji as one character', () => {
    expect(toCharacterCount('🎸')).toBe('1 character');
  });

  it.each([undefined, null, 42])('counts no character for %p', text => {
    expect(toCharacterCount(text)).toBe('0 characters');
  });
});
