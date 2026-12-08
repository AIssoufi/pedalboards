import { drawPicture, findPictureSize, listPictureUrls } from './fixture-picture.mjs';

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

describe('findPictureSize of a copy of the screenshot', () => {
  const COPY_URL = 'https://pedalboards.issoufi.fr/api/screenshots/nekobi-400w-a250b599.webp';
  const COPIED_PEDAL = { ...WIDE_PEDAL, screenshotCopies: [{ url: COPY_URL, width: 400 }] };

  it('gives the width of the copy, and the height of the same shape, rounded', () => {
    expect(findPictureSize({ url: COPY_URL, plugins: [COPIED_PEDAL] })).toEqual({ width: 400, height: 65 });
  });

  it('keeps the size of the screenshot for the screenshot itself', () => {
    expect(findPictureSize({ url: SCREENSHOT_URL, plugins: [COPIED_PEDAL] })).toEqual({ width: 985, height: 161 });
  });

  it('skips a plugin that is not one', () => {
    expect(findPictureSize({ url: COPY_URL, plugins: [null, 'nekobi', COPIED_PEDAL] })).toEqual({ width: 400, height: 65 });
  });

  it.each([
    ['no width', { url: COPY_URL }],
    ['a width of 0', { url: COPY_URL, width: 0 }],
    ['a width in a text', { url: COPY_URL, width: '400' }]
  ])('gives the size of the screenshot for a copy with %s', (_, copy) => {
    const plugin = { ...WIDE_PEDAL, screenshotCopies: [copy] };

    expect(findPictureSize({ url: COPY_URL, plugins: [plugin] })).toEqual({ width: 985, height: 161 });
  });

  it('gives the default size for a copy of a plugin without a size', () => {
    const plugin = { ...COPIED_PEDAL, imageWidth: undefined };

    expect(findPictureSize({ url: COPY_URL, plugins: [plugin] })).toEqual(DEFAULT_SIZE);
  });

  it.each([undefined, null, 'copies', [null]])('ignores the copies %j', (screenshotCopies) => {
    const plugin = { ...WIDE_PEDAL, screenshotCopies };

    expect(findPictureSize({ url: COPY_URL, plugins: [plugin] })).toEqual(DEFAULT_SIZE);
    expect(findPictureSize({ url: SCREENSHOT_URL, plugins: [plugin] })).toEqual({ width: 985, height: 161 });
  });
});

describe('listPictureUrls', () => {
  it('lists the screenshot, the thumbnail and the copies of each plugin', () => {
    const copyUrl = 'https://pedalboards.issoufi.fr/api/screenshots/nekobi-200w-9b57c3c8.webp';

    expect(listPictureUrls([{ ...WIDE_PEDAL, screenshotCopies: [{ url: copyUrl, width: 200 }] }]))
      .toEqual([SCREENSHOT_URL, THUMBNAIL_URL, copyUrl]);
  });

  it('leaves out what is not a URL', () => {
    const plugin = { screenshotUrl: 42, screenshotCopies: [null, { width: 200 }, 'copy'] };

    expect(listPictureUrls([plugin, null])).toEqual([]);
  });

  it.each([undefined, null, 'not a list', {}])('lists nothing for the plugins %j', (plugins) => {
    expect(listPictureUrls(plugins)).toEqual([]);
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
