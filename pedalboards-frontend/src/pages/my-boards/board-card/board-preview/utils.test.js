import { pickPreviewPicture } from './utils';

describe('pickPreviewPicture', () => {
  it('picks the thumbnail, else the screenshot', () => {
    expect(pickPreviewPicture({ thumbnailUrl: '/thumb.png', screenshotUrl: '/shot.png' })).toBe('/thumb.png');
    expect(pickPreviewPicture({ thumbnailUrl: ' ', screenshotUrl: '/shot.png' })).toBe('/shot.png');
  });

  it.each([[undefined], [null], [{}], [{ thumbnailUrl: 7 }]])('gives no picture for %j', (plugin) => {
    expect(pickPreviewPicture(plugin)).toBeNull();
  });
});
