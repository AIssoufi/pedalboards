// Pure helper that packs several sizes of an opaque image into one ICO file, the format of the
// tab icon, with each size stored as the PNG file that png.mjs writes

// Constants
import {
  ICO_BITS_PER_PIXEL,
  ICO_COLOR_PLANES,
  ICO_ENTRY_BYTES,
  ICO_HEADER_BYTES,
  ICO_ICON_TYPE,
  ICO_MAX_SIDE
} from './constants.mjs';

// Utils
import { encodePng, isImageSide } from './png.mjs';

/** @typedef {import('./png.mjs').RgbImage} RgbImage */

/**
 * Tells whether an ICO file can store a side: a positive integer up to 256.
 *
 * @param {unknown} value - The width or the height of an image.
 * @returns {boolean} True when the side fits on the one byte of an ICO entry.
 */
const isIcoSide = value => isImageSide(value) && value <= ICO_MAX_SIDE;

/**
 * Writes the entry of one image in the directory of an ICO file, its numbers in little-endian.
 *
 * @param {{ image: RgbImage, png: Buffer, offset: number }} params - The image, its PNG bytes and
 * where they start in the file.
 * @returns {Buffer} The 16 bytes of the entry.
 */
const buildEntry = ({ image, png, offset }) => {
  const entry = Buffer.alloc(ICO_ENTRY_BYTES);
  // A side of 256 is stored as 0: the byte cannot hold 256
  entry.writeUInt8(image.width % ICO_MAX_SIDE, 0);
  entry.writeUInt8(image.height % ICO_MAX_SIDE, 1);
  // Bytes 2 and 3: no palette, and a reserved zero
  entry.writeUInt16LE(ICO_COLOR_PLANES, 4);
  entry.writeUInt16LE(ICO_BITS_PER_PIXEL, 6);
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(offset, 12);

  return entry;
};

/**
 * Packs images into an ICO file: a header, one directory entry per image, then the PNG file of
 * each image, which every current browser reads.
 *
 * @param {RgbImage[]} images - The images, from the smallest, each side from 1 to 256 pixels.
 * @returns {Buffer} The bytes of the ICO file.
 * @throws {RangeError} When there is no image, or a side does not fit in an ICO file.
 * @example
 * encodeIco([drawBrandIcon(16), drawBrandIcon(32)]);
 */
export const encodeIco = images => {
  const hasImages = Array.isArray(images) && images.length > 0;
  if (!hasImages) {
    throw new RangeError('An ICO file needs at least one image');
  }

  // An index rather than the image: a missing image is falsy too
  const unfitIndex = images.findIndex(image => (
    !isIcoSide(image?.width) || !isIcoSide(image?.height)
  ));
  const hasUnfitImage = unfitIndex !== -1;
  if (hasUnfitImage) {
    const sides = `${images[unfitIndex]?.width} × ${images[unfitIndex]?.height}`;
    throw new RangeError(`An ICO file holds sides from 1 to ${ICO_MAX_SIDE} pixels, not ${sides}`);
  }

  const pngs = images.map(image => encodePng(image));
  const header = Buffer.alloc(ICO_HEADER_BYTES);
  header.writeUInt16LE(ICO_ICON_TYPE, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = ICO_HEADER_BYTES + ICO_ENTRY_BYTES * images.length;
  const entries = images.map((image, index) => {
    const entry = buildEntry({ image, png: pngs[index], offset });
    offset += pngs[index].length;

    return entry;
  });

  return Buffer.concat([header, ...entries, ...pngs]);
};
