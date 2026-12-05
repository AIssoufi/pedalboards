// Utils
import { buildBypassLabel, pickPedalPicture } from './utils';

describe('buildBypassLabel', () => {
  it('offers to bypass a pedal that is on', () => {
    expect(buildBypassLabel({ title: 'AutoFilter', isOn: true })).toBe('AutoFilter on, click to bypass');
  });

  it('offers to turn on a bypassed pedal', () => {
    expect(buildBypassLabel({ title: 'Distortion', isOn: false })).toBe('Distortion bypassed, click to turn on');
  });
});

describe('pickPedalPicture', () => {
  it('takes the screenshot with its size', () => {
    const plugin = { screenshotUrl: '/abgate.png', thumbnailUrl: '/abgate-small.png', imageWidth: 220, imageHeight: 300 };

    expect(pickPedalPicture(plugin)).toEqual({ url: '/abgate.png', width: 220, height: 300 });
  });

  it('leaves out a size that is not one', () => {
    expect(pickPedalPicture({ screenshotUrl: '/abgate.png', imageWidth: -4, imageHeight: 'tall' }))
      .toEqual({ url: '/abgate.png', width: undefined, height: undefined });
  });

  it('falls back on the thumbnail, without a size', () => {
    expect(pickPedalPicture({ screenshotUrl: '  ', thumbnailUrl: '/abgate-small.png' })).toEqual({ url: '/abgate-small.png' });
  });

  it.each([
    ['a plugin without pictures', { label: 'abGate' }],
    ['blank addresses', { screenshotUrl: '', thumbnailUrl: ' ' }],
    ['addresses that are not text', { screenshotUrl: 3, thumbnailUrl: {} }],
    ['no plugin', undefined],
    ['null', null]
  ])('gives no picture for %s', (description, plugin) => {
    expect(pickPedalPicture(plugin)).toBeNull();
  });
});
