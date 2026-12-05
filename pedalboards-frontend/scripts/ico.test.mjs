// Constants
import {
  ICO_BITS_PER_PIXEL,
  ICO_COLOR_PLANES,
  ICO_ENTRY_BYTES,
  ICO_HEADER_BYTES,
  ICO_ICON_TYPE,
  ICO_MAX_SIDE,
  RGB_CHANNELS
} from './constants.mjs';

// Utils
import { encodeIco } from './ico.mjs';
import { decodeIco } from './ico-test-utils.mjs';
import { decodePng } from './png-test-utils.mjs';

const AMBER = [0xff, 0xb2, 0x24];

const fillImage = side => ({
  width: side,
  height: side,
  pixels: new Uint8Array(Array.from({ length: side * side }, () => AMBER).flat())
});

describe('encodeIco', () => {
  const images = [fillImage(2), fillImage(3)];
  const ico = encodeIco(images);
  const decoded = decodeIco(ico);

  it('opens with the header of an icon', () => {
    expect(decoded.reserved).toBe(0);
    expect(decoded.type).toBe(ICO_ICON_TYPE);
    expect(decoded.images).toHaveLength(images.length);
  });

  it('describes each image in its entry', () => {
    decoded.images.forEach((entry, index) => {
      expect(entry.width).toBe(images[index].width);
      expect(entry.height).toBe(images[index].height);
      expect(entry.planes).toBe(ICO_COLOR_PLANES);
      expect(entry.bitsPerPixel).toBe(ICO_BITS_PER_PIXEL);
    });
  });

  it('stores each image as a PNG file that holds its pixels', () => {
    decoded.images.forEach((entry, index) => {
      const png = decodePng(entry.png);

      expect(png.width).toBe(images[index].width);
      expect([...png.pixels]).toEqual([...images[index].pixels]);
    });
  });

  it('puts the images one after the other, right after the directory', () => {
    const directoryEnd = ICO_HEADER_BYTES + ICO_ENTRY_BYTES * images.length;
    const [first, second] = decoded.images;

    expect(ico.indexOf(first.png)).toBe(directoryEnd);
    expect(ico.indexOf(second.png)).toBe(directoryEnd + first.png.length);
    expect(ico).toHaveLength(directoryEnd + first.png.length + second.png.length);
  });

  it('stores a side of 256 as 0', () => {
    const largest = encodeIco([fillImage(ICO_MAX_SIDE)]);

    expect(largest.readUInt8(ICO_HEADER_BYTES)).toBe(0);
    expect(decodeIco(largest).images[0].width).toBe(ICO_MAX_SIDE);
  });

  it('packs a one-pixel image', () => {
    const [entry] = decodeIco(encodeIco([fillImage(1)])).images;

    expect(decodePng(entry.png).pixels).toHaveLength(RGB_CHANNELS);
  });

  it.each([
    ['no list', undefined],
    ['an empty list', []],
    ['a text', 'favicon']
  ])('refuses %s', (_case, value) => {
    expect(() => encodeIco(value)).toThrow(RangeError);
  });

  it.each([
    ['a side over 256', fillImage(ICO_MAX_SIDE + 1)],
    ['a side of 0', { width: 0, height: 0, pixels: new Uint8Array(0) }],
    ['a missing image', undefined],
    ['an image with no sides', {}]
  ])('refuses %s', (_case, image) => {
    expect(() => encodeIco([fillImage(1), image])).toThrow(RangeError);
  });
});
