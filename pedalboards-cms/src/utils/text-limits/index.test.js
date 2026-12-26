// Utils
import { isTooLong, toLengthError } from '.';

const MAX_LENGTH = 5;

describe('isTooLong', () => {
  it.each([
    ['one character under the limit', 'abcd', false],
    ['the exact limit', 'abcde', false],
    ['one character over the limit', 'abcdef', true],
    ['spaces around a text that fits', '  abcde \n', false],
    ['spaces inside a text', 'ab  cd', true],
    ['a simple emoji as one character', 'abcd😀', false],
    ['one more character than a simple emoji leaves', 'abcde😀', true],
    ['a line feed as one character', 'ab\ncd', false],
    ['a CRLF as one character', 'ab\r\ncd', false],
    ['an empty text', '', false]
  ])('reads %s', (label, value, expected) => {
    expect(isTooLong({ value, maxLength: MAX_LENGTH })).toBe(expected);
  });

  it.each([undefined, null, 42, ['abcdef']])('finds %p, which is no text, short enough', value => {
    expect(isTooLong({ value, maxLength: MAX_LENGTH })).toBe(false);
  });

  it.each([undefined, null, NaN, Infinity, '5'])('sets no limit for %p', maxLength => {
    expect(isTooLong({ value: 'abcdef', maxLength })).toBe(false);
  });

  it('finds nothing too long without parameters', () => {
    expect(isTooLong()).toBe(false);
  });
});

describe('toLengthError', () => {
  it('gives the limit in the message', () => {
    expect(toLengthError({ value: 'abcdef', maxLength: MAX_LENGTH })).toBe('Use 5 characters at most.');
  });

  it('separates the thousands as the count of the description does', () => {
    expect(toLengthError({ value: 'x'.repeat(2001), maxLength: 2000 })).toBe('Use 2,000 characters at most.');
  });

  it('gives no message at the exact limit', () => {
    expect(toLengthError({ value: 'x'.repeat(2000), maxLength: 2000 })).toBe('');
  });

  it('gives no message without parameters', () => {
    expect(toLengthError()).toBe('');
  });
});
