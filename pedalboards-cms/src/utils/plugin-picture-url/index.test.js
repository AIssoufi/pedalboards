// Utils
import { pickPictureUrl } from '.';

const THUMBNAIL_URL = 'https://cdn/thumb.png';
const SCREENSHOT_URL = 'https://cdn/shot.png';

describe('pickPictureUrl', () => {
  it('picks the thumbnail of the plugin', () => {
    expect(pickPictureUrl({ thumbnailUrl: THUMBNAIL_URL, screenshotUrl: SCREENSHOT_URL }))
      .toBe(THUMBNAIL_URL);
  });

  it.each([
    ['a missing thumbnail', undefined],
    ['an empty thumbnail', ''],
    ['a thumbnail of spaces', '   '],
    ['a thumbnail that is not a text', 42]
  ])('falls back on the screenshot for %s', (label, thumbnailUrl) => {
    expect(pickPictureUrl({ thumbnailUrl, screenshotUrl: SCREENSHOT_URL })).toBe(SCREENSHOT_URL);
  });

  it.each([
    ['a plugin without pictures', {}],
    ['a plugin with blank pictures', { thumbnailUrl: ' ', screenshotUrl: '' }],
    ['no plugin', undefined],
    ['null', null]
  ])('gives an empty text for %s', (label, plugin) => {
    expect(pickPictureUrl(plugin)).toBe('');
  });
});
