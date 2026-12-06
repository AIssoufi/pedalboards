// Utils
import { toSentenceTail } from './utils';

describe('toSentenceTail', () => {
  it.each([
    ['No pedal', 'no pedal'],
    ['4 pedals, updated today', '4 pedals, updated today'],
    ['Élan', 'élan'],
    ['x', 'x']
  ])('continues a sentence with %j', (text, tail) => {
    expect(toSentenceTail(text)).toBe(tail);
  });

  it.each([[''], [null], [undefined], [42]])('gives a blank text for %j', (text) => {
    expect(toSentenceTail(text)).toBe('');
  });
});
