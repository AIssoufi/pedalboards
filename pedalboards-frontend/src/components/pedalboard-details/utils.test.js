// Utils
import { hasPedalboards, splitDescription, toScreenshotStyle } from './utils';

const AUTOFILTER_DESCRIPTION = 'A versatile selection of filters. The cutoff can be modulated.\n\n'
  + 'The extent of filter modulation is set\nthrough the range parameter.\n\n'
  + 'source: http://quitte.de/dsp/caps.html#AutoFilter';

describe('splitDescription', () => {
  it('splits the paragraphs and leaves out the source line', () => {
    expect(splitDescription(AUTOFILTER_DESCRIPTION)).toEqual([
      'A versatile selection of filters. The cutoff can be modulated.',
      'The extent of filter modulation is set\nthrough the range parameter.'
    ]);
  });

  it('keeps a paragraph that mentions a URL among other words', () => {
    expect(splitDescription('Ported from http://plugin.org.uk by Steve.')).toEqual(['Ported from http://plugin.org.uk by Steve.']);
  });

  it('trims the paragraphs and skips the blank ones', () => {
    expect(splitDescription('  One. \n \n\n\n Two.\n')).toEqual(['One.', 'Two.']);
  });

  it('keeps markup as text', () => {
    expect(splitDescription('<b>Bold</b>')).toEqual(['<b>Bold</b>']);
  });

  it.each([undefined, null, '', '   ', 3, ['A']])('gives no paragraph for %j', (description) => {
    expect(splitDescription(description)).toEqual([]);
  });
});

describe('hasPedalboards', () => {
  it.each([1, 42, 0.5])('accepts %p', (value) => {
    expect(hasPedalboards(value)).toBe(true);
  });

  it.each([0, -1, NaN, Infinity, undefined, null, 'abc', '3'])('refuses %p', (value) => {
    expect(hasPedalboards(value)).toBe(false);
  });
});

describe('toScreenshotStyle', () => {
  it.each([[261, 430], [1, 1], [985, 161]])('holds the height and ratio of a %p by %p screenshot', (imageWidth, imageHeight) => {
    expect(toScreenshotStyle({ imageWidth, imageHeight })).toEqual({
      '--screenshot-height': `${imageHeight}px`,
      '--screenshot-ratio': `${imageWidth} / ${imageHeight}`
    });
  });

  it.each([
    undefined, null, 0, -1, 261.5, NaN, Infinity, '430', '', true, {}, []
  ])('gives no style for a height of %p', (imageHeight) => {
    expect(toScreenshotStyle({ imageWidth: 261, imageHeight })).toBeUndefined();
  });

  it.each([
    undefined, null, 0, -1, 261.5, NaN, Infinity, '261', '', true, {}, []
  ])('gives no style for a width of %p', (imageWidth) => {
    expect(toScreenshotStyle({ imageWidth, imageHeight: 430 })).toBeUndefined();
  });

  it('gives no style without a size', () => {
    expect(toScreenshotStyle({})).toBeUndefined();
    expect(toScreenshotStyle()).toBeUndefined();
  });
});
