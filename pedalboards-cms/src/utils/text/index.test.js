// Utils
import { isNonEmptyText, toSentenceStart } from '.';

describe('isNonEmptyText', () => {
  it('accepts a text of one character or more', () => {
    expect(isNonEmptyText('a')).toBe(true);
    expect(isNonEmptyText('plugin not found')).toBe(true);
  });

  it('accepts a text made of spaces', () => {
    expect(isNonEmptyText(' ')).toBe(true);
  });

  it('refuses an empty text', () => {
    expect(isNonEmptyText('')).toBe(false);
  });

  it('refuses a missing value', () => {
    expect(isNonEmptyText()).toBe(false);
    expect(isNonEmptyText(null)).toBe(false);
  });

  it('refuses a value that is not a text', () => {
    expect(isNonEmptyText(404)).toBe(false);
    expect(isNonEmptyText(NaN)).toBe(false);
    expect(isNonEmptyText(['plugin not found'])).toBe(false);
    expect(isNonEmptyText({ msg: 'plugin not found' })).toBe(false);
  });
});

describe('toSentenceStart', () => {
  it.each([
    ['the author gets an email.', 'The author gets an email.'],
    ['Léa gets an email.', 'Léa gets an email.'],
    ['élise', 'Élise'],
    ['a', 'A'],
    [' the author', ' the author']
  ])('starts %j with a capital', (value, sentence) => {
    expect(toSentenceStart(value)).toBe(sentence);
  });

  it.each(['', null, undefined, 42, ['the']])('gives an empty text for %j', (value) => {
    expect(toSentenceStart(value)).toBe('');
  });
});
