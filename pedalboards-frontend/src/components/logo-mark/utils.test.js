// Utils
import { getBaselineOffset, toMarkSize } from './utils';

describe('toMarkSize', () => {
  it.each([
    [28, 28],
    [16, 16],
    [0.5, 0.5]
  ])('keeps a positive size of %s pixels', (size, expected) => {
    expect(toMarkSize(size)).toBe(expected);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['zero', 0],
    ['a negative size', -28],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['a numeric string', '28'],
    ['an object', { size: 28 }]
  ])('falls back on 28 pixels for %s', (_label, size) => {
    expect(toMarkSize(size)).toBe(28);
  });
});

describe('getBaselineOffset', () => {
  it('drops a mark of 28 pixels by its part under the knob, 20 of its 64 units', () => {
    expect(getBaselineOffset(28)).toBe('-8.75px');
  });

  it('follows the size of the mark', () => {
    expect(getBaselineOffset(64)).toBe('-20px');
    expect(getBaselineOffset(16)).toBe('-5px');
  });

  it('drops the default mark for a size that is not valid', () => {
    expect(getBaselineOffset()).toBe('-8.75px');
    expect(getBaselineOffset(-1)).toBe('-8.75px');
    expect(getBaselineOffset('large')).toBe('-8.75px');
  });
});
