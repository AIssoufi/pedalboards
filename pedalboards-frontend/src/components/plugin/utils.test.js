// Constants
import { DEFAULT_PEDAL_SIZES } from './constants';

// Utils
import {
  buildCompareCheckboxName, buildFavouriteButtonName, buildPedalPicture, toListableCopies, toPedalSizes
} from './utils';

describe('buildFavouriteButtonName', () => {
  it('names the button after the plugin', () => {
    expect(buildFavouriteButtonName(' abGate ')).toBe('Favourite abGate');
  });

  it.each(['', '  ', null, undefined, 42])('names it "Favourite" alone for %j', (title) => {
    expect(buildFavouriteButtonName(title)).toBe('Favourite');
  });
});

describe('buildCompareCheckboxName', () => {
  it('names the checkbox after the plugin', () => {
    expect(buildCompareCheckboxName(' abGate ')).toBe('Compare abGate');
  });

  it.each(['', '  ', null, undefined, 42])('names it "Compare" alone for %j', (title) => {
    expect(buildCompareCheckboxName(title)).toBe('Compare');
  });
});

describe('toListableCopies', () => {
  const NARROW = { url: 'https://example.com/a-200w.webp', width: 200 };
  const WIDE = { url: 'https://example.com/a-400w.webp', width: 400 };

  it('sorts the copies from the narrowest', () => {
    expect(toListableCopies([WIDE, NARROW])).toEqual([NARROW, WIDE]);
  });

  it('keeps the first copy of each width', () => {
    const sameWidth = { url: 'https://example.com/b-200w.webp', width: 200 };

    expect(toListableCopies([NARROW, sameWidth, WIDE])).toEqual([NARROW, WIDE]);
  });

  it.each([undefined, null, 'copies', 42, {}])('gives no copy for %j', (copies) => {
    expect(toListableCopies(copies)).toEqual([]);
  });

  it.each([
    ['null', null],
    ['a text', 'https://example.com/a.webp'],
    ['without address', { width: 200 }],
    ['with a blank address', { url: '  ', width: 200 }],
    ['with an address holding a space', { url: 'https://example.com/a b.webp', width: 200 }],
    ['with an address that is not a text', { url: 42, width: 200 }],
    ['without width', { url: NARROW.url }],
    ['with a width of zero', { url: NARROW.url, width: 0 }],
    ['with a negative width', { url: NARROW.url, width: -200 }],
    ['with a fractional width', { url: NARROW.url, width: 200.5 }],
    ['with a width as a text', { url: NARROW.url, width: '200' }],
    ['with a width that is NaN', { url: NARROW.url, width: Number.NaN }]
  ])('leaves out a copy %s', (_case, copy) => {
    expect(toListableCopies([copy, WIDE])).toEqual([WIDE]);
  });
});

describe('toPedalSizes', () => {
  it('gives the width of a pedal 190 pixels high, rounded up', () => {
    expect(toPedalSizes({ imageWidth: 261, imageHeight: 430 })).toBe('116px');
    expect(toPedalSizes({ imageWidth: 400, imageHeight: 368 })).toBe('207px');
  });

  it('gives a square pedal its height as width', () => {
    expect(toPedalSizes({ imageWidth: 300, imageHeight: 300 })).toBe('190px');
  });

  it.each([
    ['missing', undefined, undefined],
    ['missing its height', 261, undefined],
    ['missing its width', undefined, 430],
    ['zero', 0, 430],
    ['negative', 261, -430],
    ['NaN', Number.NaN, 430],
    ['a text', '261', '430'],
    ['null', null, null]
  ])('falls back to the widest pedal when the size is %s', (_case, imageWidth, imageHeight) => {
    expect(toPedalSizes({ imageWidth, imageHeight })).toBe(DEFAULT_PEDAL_SIZES);
  });
});

describe('buildPedalPicture', () => {
  const SCREENSHOT = 'https://example.com/a.png';
  const THUMBNAIL = 'https://example.com/a-thumbnail.png';
  const COPIES = [
    { url: 'https://example.com/a-400w.webp', width: 400 },
    { url: 'https://example.com/a-200w.webp', width: 200 }
  ];

  it('loads the narrowest copy, and lists every copy with the width of the pedal', () => {
    expect(buildPedalPicture({
      screenshotUrl: SCREENSHOT, screenshotCopies: COPIES, imageWidth: 600, imageHeight: 380
    })).toEqual({
      src: 'https://example.com/a-200w.webp',
      srcSet: 'https://example.com/a-200w.webp 200w, https://example.com/a-400w.webp 400w',
      sizes: '300px'
    });
  });

  it('lists a single copy, with the default width of a screenshot without size', () => {
    expect(buildPedalPicture({ screenshotUrl: SCREENSHOT, screenshotCopies: [COPIES[1]] })).toEqual({
      src: 'https://example.com/a-200w.webp',
      srcSet: 'https://example.com/a-200w.webp 200w',
      sizes: DEFAULT_PEDAL_SIZES
    });
  });

  it.each([undefined, [], [{ url: '', width: 200 }], 'copies'])(
    'loads the screenshot itself when its copies are %j',
    (screenshotCopies) => {
      expect(buildPedalPicture({ screenshotUrl: SCREENSHOT, thumbnailUrl: THUMBNAIL, screenshotCopies }))
        .toEqual({ src: SCREENSHOT });
    }
  );

  it.each([undefined, null, '', '  ', 42])('loads the thumbnail, never the copies, when the screenshot is %j', (screenshotUrl) => {
    expect(buildPedalPicture({ screenshotUrl, thumbnailUrl: THUMBNAIL, screenshotCopies: COPIES }))
      .toEqual({ src: THUMBNAIL });
  });

  it.each([undefined, null, '', '  ', 42])('gives no picture without a screenshot when the thumbnail is %j', (thumbnailUrl) => {
    expect(buildPedalPicture({ thumbnailUrl, screenshotCopies: COPIES })).toBeNull();
  });
});
