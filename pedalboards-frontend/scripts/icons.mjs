// Pure helpers of the install icons: they draw the icon in memory, for png.mjs to encode

// Constants
import {
  HALO_FALLOFF_EXPONENT,
  ICON_BACKGROUND_RGB,
  ICON_LED_RGB,
  LED_ICON,
  RGB_CHANNELS,
  SAMPLES_PER_AXIS
} from './constants.mjs';

// Utils
import { isImageSide } from './png.mjs';

/** @typedef {import('./png.mjs').RgbImage} RgbImage */

/**
 * @typedef {object} BlendColorsParams
 * @property {number[]} base - Red, green and blue of the color below, from 0 to 255.
 * @property {number[]} overlay - Red, green and blue of the color laid over it, from 0 to 255.
 * @property {number} opacity - Opacity of the overlay, from 0 (the base alone) to 1 (the overlay
 * alone). A value out of that range is clamped to it, and a value that is not a finite number
 * counts as 0.
 */

/**
 * Lays a color over another one with an opacity, as a translucent layer does.
 *
 * @param {BlendColorsParams} params - The two colors and the opacity of the one on top.
 * @returns {number[]} Red, green and blue of the result, from 0 to 255, not rounded.
 * @example
 * blendColors({ base: [0, 0, 0], overlay: [200, 100, 0], opacity: 0.5 }); // [100, 50, 0]
 */
export const blendColors = ({ base, overlay, opacity }) => {
  const safeOpacity = Number.isFinite(opacity) ? Math.min(Math.max(opacity, 0), 1) : 0;

  return base.map((value, channel) => value + (overlay[channel] - value) * safeOpacity);
};

/**
 * Gives the opacity of the halo at a distance from the center of the LED: the opacity of
 * LED_ICON at the edge of the LED, fading out to nothing at the edge of the halo.
 *
 * @param {number} distance - Distance from the center of the LED, in fractions of the icon side.
 * @returns {number} The opacity, from 0 to LED_ICON.haloOpacity: 0 inside the LED, past the halo,
 * or for a distance that is not a number.
 * @example
 * toHaloOpacity(0.3); // 0.15, halfway across the halo
 */
export const toHaloOpacity = distance => {
  const progress = (distance - LED_ICON.radius) / (LED_ICON.haloRadius - LED_ICON.radius);
  // False for NaN, so a distance that is not a number draws no halo
  const isInHalo = progress >= 0 && progress < 1;

  if (!isInHalo) {
    return 0;
  }

  return LED_ICON.haloOpacity * (1 - progress) ** HALO_FALLOFF_EXPONENT;
};

/**
 * Gives the color of the icon at a point: the LED, its halo over the background, or the
 * background alone.
 *
 * @param {{ x: number, y: number }} params - The point, in fractions of the icon side.
 * @returns {number[]} Red, green and blue, from 0 to 255.
 */
const readIconColor = ({ x, y }) => {
  const distance = Math.hypot(x - LED_ICON.centerX, y - LED_ICON.centerY);

  if (distance <= LED_ICON.radius) {
    return ICON_LED_RGB;
  }

  return blendColors({
    base: ICON_BACKGROUND_RGB,
    overlay: ICON_LED_RGB,
    opacity: toHaloOpacity(distance)
  });
};

/**
 * Draws the brand icon: the lit amber LED of the logo, with its halo, on the page color of the
 * dark theme. Each pixel blends several samples, so the edge of the LED is smooth at any size.
 *
 * @param {number} size - Width and height of the icon in pixels, a positive integer.
 * @returns {RgbImage} The square icon.
 * @throws {RangeError} When the size is not a positive integer.
 * @example
 * drawBrandIcon(192).pixels.length; // 192 * 192 * 3
 */
export const drawBrandIcon = size => {
  if (!isImageSide(size)) {
    throw new RangeError(`An icon size must be a positive integer, not ${size}`);
  }

  const pixels = new Uint8Array(size * size * RGB_CHANNELS);
  const samplesPerPixel = SAMPLES_PER_AXIS ** 2;

  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      const sums = new Array(RGB_CHANNELS).fill(0);

      for (let sampleRow = 0; sampleRow < SAMPLES_PER_AXIS; sampleRow += 1) {
        for (let sampleColumn = 0; sampleColumn < SAMPLES_PER_AXIS; sampleColumn += 1) {
          // Samples sit at the centers of an even grid inside the pixel
          const x = (column + (sampleColumn + 0.5) / SAMPLES_PER_AXIS) / size;
          const y = (row + (sampleRow + 0.5) / SAMPLES_PER_AXIS) / size;

          readIconColor({ x, y }).forEach((value, channel) => {
            sums[channel] += value;
          });
        }
      }

      const offset = (row * size + column) * RGB_CHANNELS;
      sums.forEach((sum, channel) => {
        pixels[offset + channel] = Math.round(sum / samplesPerPixel);
      });
    }
  }

  return { width: size, height: size, pixels };
};

/**
 * Names the file of an install icon, as the manifest lists it.
 *
 * @param {number} size - Width and height of the icon in pixels.
 * @returns {string} The file name in `public/`.
 * @example
 * toIconFileName(192); // 'icon-192.png'
 */
export const toIconFileName = size => `icon-${size}.png`;
