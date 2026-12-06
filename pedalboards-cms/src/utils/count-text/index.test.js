// Utils
import { formatCount } from '.';

const WORDS = Object.freeze({ one: 'hidden board', many: 'hidden boards' });

describe('formatCount', () => {
  it.each([
    [{ shown: 3, total: 3 }, '3 hidden boards'],
    [{ shown: 1, total: 1 }, '1 hidden board'],
    [{ shown: 0, total: 0 }, '0 hidden boards'],
    [{ shown: 200, total: 340 }, '200 of 340 hidden boards'],
    [{ shown: 1, total: 2 }, '1 of 2 hidden boards']
  ])('writes %j as %j', (counts, text) => {
    expect(formatCount({ ...counts, words: WORDS })).toBe(text);
  });

  it.each([null, undefined, -1, 1.5, '4'])('counts the items shown for a total of %j', (total) => {
    expect(formatCount({ shown: 2, total, words: WORDS })).toBe('2 hidden boards');
  });

  it('never gives a total below the items shown', () => {
    expect(formatCount({ shown: 4, total: 2, words: WORDS })).toBe('4 hidden boards');
  });

  it.each([undefined, -3, 2.5, 'two'])('counts no item for a count shown of %j', (shown) => {
    expect(formatCount({ shown, total: 0, words: WORDS })).toBe('0 hidden boards');
  });

  it('writes the number alone without words, or without parameters', () => {
    expect(formatCount({ shown: 2, total: 2 })).toBe('2');
    expect(formatCount({ shown: 1, total: 1, words: { one: 42 } })).toBe('1');
    expect(formatCount()).toBe('0');
  });
});
