import { drawPicture, findPictureSize } from './fixture-picture.mjs';

const SCREENSHOT_URL = 'https://api.moddevices.com/v2/lv2/plugins/1/screenshot/';
const THUMBNAIL_URL = 'https://api.moddevices.com/v2/lv2/plugins/1/thumbnail/';
const WIDE_PEDAL = {
  screenshotUrl: SCREENSHOT_URL, thumbnailUrl: THUMBNAIL_URL, imageWidth: 985, imageHeight: 161
};
const DEFAULT_SIZE = { width: 200, height: 320 };

describe('findPictureSize', () => {
  it.each([SCREENSHOT_URL, THUMBNAIL_URL])('gives the size of the screenshot for %s', (url) => {
    expect(findPictureSize({ url, plugins: [WIDE_PEDAL] })).toEqual({ width: 985, height: 161 });
  });

  it('gives the default size for a URL that no plugin names', () => {
    expect(findPictureSize({ url: 'https://example.com/x.png', plugins: [WIDE_PEDAL] })).toEqual(DEFAULT_SIZE);
  });

  it.each([
    ['no width', { imageWidth: undefined }],
    ['a null height', { imageHeight: null }],
    ['a width of 0', { imageWidth: 0 }],
    ['a negative height', { imageHeight: -161 }],
    ['a fractional width', { imageWidth: 98.5 }],
    ['a width in a text', { imageWidth: '985' }],
    ['a NaN height', { imageHeight: Number.NaN }]
  ])('gives the default size for a plugin with %s', (_, size) => {
    expect(findPictureSize({ url: SCREENSHOT_URL, plugins: [{ ...WIDE_PEDAL, ...size }] })).toEqual(DEFAULT_SIZE);
  });

  it.each([undefined, null, 'not a list', {}])('gives the default size for the plugins %s', (plugins) => {
    expect(findPictureSize({ url: SCREENSHOT_URL, plugins })).toEqual(DEFAULT_SIZE);
  });

  it('gives the default size for a missing URL, even beside a plugin without pictures', () => {
    expect(findPictureSize({ url: undefined, plugins: [{ imageWidth: 10, imageHeight: 10 }] })).toEqual(DEFAULT_SIZE);
  });
});

describe('drawPicture', () => {
  it('draws an SVG rectangle of the size of the screenshot', () => {
    const svg = drawPicture({ url: THUMBNAIL_URL, plugins: [WIDE_PEDAL] });

    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="985" height="161">/);
    expect(svg).toContain('<rect width="985" height="161" fill="gray"/>');
  });

  it('draws the default size without plugins', () => {
    expect(drawPicture({ url: THUMBNAIL_URL })).toContain('width="200" height="320"');
  });
});
