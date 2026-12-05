// Test helper that reads back the ICO files that ico.mjs writes

// Constants
import { ICO_ENTRY_BYTES, ICO_HEADER_BYTES, ICO_MAX_SIDE } from './constants.mjs';

/**
 * @typedef {object} IcoImage
 * @property {number} width - Width that the entry declares, 256 for a stored 0.
 * @property {number} height - Height that the entry declares, 256 for a stored 0.
 * @property {number} planes - Color planes that the entry declares.
 * @property {number} bitsPerPixel - Bits per pixel that the entry declares.
 * @property {Buffer} png - The bytes that the entry points to.
 */

/**
 * Splits an ICO file into its header fields and its images.
 *
 * @param {Buffer} ico - The bytes of the file.
 * @returns {{ reserved: number, type: number, images: IcoImage[] }} The header and each image.
 */
export const decodeIco = ico => {
  const count = ico.readUInt16LE(4);
  const images = Array.from({ length: count }, (_image, index) => {
    const entryStart = ICO_HEADER_BYTES + index * ICO_ENTRY_BYTES;
    const length = ico.readUInt32LE(entryStart + 8);
    const offset = ico.readUInt32LE(entryStart + 12);

    return {
      width: ico.readUInt8(entryStart) || ICO_MAX_SIDE,
      height: ico.readUInt8(entryStart + 1) || ICO_MAX_SIDE,
      planes: ico.readUInt16LE(entryStart + 4),
      bitsPerPixel: ico.readUInt16LE(entryStart + 6),
      png: ico.subarray(offset, offset + length)
    };
  });

  return { reserved: ico.readUInt16LE(0), type: ico.readUInt16LE(2), images };
};
