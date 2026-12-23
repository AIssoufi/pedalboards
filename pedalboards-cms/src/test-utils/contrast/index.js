// Constants
const HEX_COLOR_PATTERN = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
const RGBA_COLOR_PATTERN = /^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/;
const HEX_RADIX = 16;
const MAX_CHANNEL = 255;
// Relative luminance of WCAG 2.2: how a channel of sRGB becomes linear, and the weight of each one
const LINEAR_THRESHOLD = 0.04045;
const LINEAR_DIVISOR = 12.92;
const GAMMA_OFFSET = 0.055;
const GAMMA = 2.4;
const CHANNEL_WEIGHTS = [0.2126, 0.7152, 0.0722];
// What WCAG 2.2 adds to both luminances of a contrast ratio
const FLARE = 0.05;

/**
 * Reads a color of the design tokens.
 *
 * @param {string} color - Such as `#167345` or `rgba(30, 142, 87, 0.10)`.
 * @returns {{ channels: number[], alpha: number }} Its red, green and blue, from 0 to 255, and its
 *   opacity.
 * @throws {TypeError} When the text is not such a color.
 */
const parseColor = color => {
  const hexChannels = HEX_COLOR_PATTERN.exec(color)?.slice(1);
  if (hexChannels) {
    return { channels: hexChannels.map(channel => parseInt(channel, HEX_RADIX)), alpha: 1 };
  }

  const rgbaValues = RGBA_COLOR_PATTERN.exec(color)?.slice(1).map(Number);
  if (rgbaValues) return { channels: rgbaValues.slice(0, 3), alpha: rgbaValues[3] };

  throw new TypeError(`Not a color of the tokens: ${color}`);
};

const toLinear = channel => {
  const value = channel / MAX_CHANNEL;

  return value <= LINEAR_THRESHOLD
    ? value / LINEAR_DIVISOR
    : ((value + GAMMA_OFFSET) / (1 + GAMMA_OFFSET)) ** GAMMA;
};

const computeLuminance = channels => channels.reduce(
  (luminance, channel, index) => luminance + CHANNEL_WEIGHTS[index] * toLinear(channel),
  0
);

/**
 * Computes the contrast ratio of WCAG 2.2 between a text and what is behind it.
 *
 * @param {object} params
 * @param {string} params.color - Color of the text, opaque.
 * @param {string} params.background - Color behind the text, which may let the surface through.
 * @param {string} [params.surface=params.background] - Opaque color under the background.
 * @param {number} [params.brightness=1] - Factor of the `brightness()` filter over them all.
 * @returns {number} The ratio, from 1 to 21.
 */
const computeContrast = ({
  color, background, surface = background, brightness = 1
}) => {
  const { channels: backgroundChannels, alpha } = parseColor(background);
  const { channels: surfaceChannels } = parseColor(surface);
  const brighten = channel => Math.min(MAX_CHANNEL, channel * brightness);

  const textLuminance = computeLuminance(parseColor(color).channels.map(brighten));
  const backgroundLuminance = computeLuminance(backgroundChannels.map(
    (channel, index) => brighten(channel * alpha + surfaceChannels[index] * (1 - alpha))
  ));
  const lightest = Math.max(textLuminance, backgroundLuminance);
  const darkest = Math.min(textLuminance, backgroundLuminance);

  return (lightest + FLARE) / (darkest + FLARE);
};

export { computeContrast, parseColor };
