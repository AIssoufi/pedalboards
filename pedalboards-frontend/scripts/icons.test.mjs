// Dependencies
import { readFileSync } from 'node:fs';

// Constants
import {
  APPLE_TOUCH_ICON_FILE_NAME,
  APPLE_TOUCH_ICON_SIZE,
  FAVICON_FILE_NAME,
  FAVICON_SIZES,
  ICON_BACKGROUND_COLOR,
  ICON_BACKGROUND_RGB,
  ICON_LED_COLOR,
  ICON_LED_RGB,
  ICON_SIZES,
  LED_ICON,
  RGB_CHANNELS
} from './constants.mjs';

// Utils
import { decodeIco } from './ico-test-utils.mjs';
import { blendColors, drawBrandIcon, toHaloOpacity, toIconFileName } from './icons.mjs';
import { decodePng } from './png-test-utils.mjs';

const GENERATE_HINT = 'an icon of public/ differs from icons.mjs: run `pnpm generate:icons`';

const MANIFEST_PATH = '../public/manifest.json';
const PAGE_PATH = '../index.html';
const TOKENS_PATH = '../src/styles/tokens.css';
const PUBLIC_PATH = '../public/';

// Launchers that crop icons to their own shape keep the circle of this radius, in icon sides
const SAFE_ZONE_RADIUS = 0.4;

const BLACK = [0, 0, 0];
const WHITE = [255, 255, 255];
const GREEN_CHANNEL = 1;

// The path stays a variable: Vite rewrites `new URL` around a literal path into the URL of an asset
const readProjectFile = ({ relativePath, encoding }) => (
  readFileSync(new URL(relativePath, import.meta.url), encoding)
);

const readPixel = ({ image, x, y }) => {
  const pixelIndex = Math.floor(y * image.height) * image.width + Math.floor(x * image.width);
  const offset = pixelIndex * RGB_CHANNELS;

  return [...image.pixels.slice(offset, offset + RGB_CHANNELS)];
};

const toHexColor = rgb => (
  `#${rgb.map(value => value.toString(16).padStart(2, '0')).join('')}`.toUpperCase()
);

// The sizes of square icons as the `sizes` attribute and the manifest write them: '16x16 32x32'
const toSizesAttribute = sizes => sizes.map(size => `${size}x${size}`).join(' ');

describe('blendColors', () => {
  it.each([
    ['the base alone at 0', 0, BLACK],
    ['the overlay alone at 1', 1, WHITE],
    ['the middle at 0.5', 0.5, [127.5, 127.5, 127.5]]
  ])('gives %s', (_case, opacity, expected) => {
    expect(blendColors({ base: BLACK, overlay: WHITE, opacity })).toEqual(expected);
  });

  it.each([
    ['below 0', -1, BLACK],
    ['above 1', 2, WHITE]
  ])('clamps an opacity %s', (_case, opacity, expected) => {
    expect(blendColors({ base: BLACK, overlay: WHITE, opacity })).toEqual(expected);
  });

  it.each([Number.NaN, Infinity, '0.5', undefined, null])(
    'keeps the base for an opacity of %s',
    opacity => {
      expect(blendColors({ base: BLACK, overlay: WHITE, opacity })).toEqual(BLACK);
    }
  );

  it('blends each channel apart', () => {
    expect(blendColors({ base: [0, 100, 200], overlay: [100, 100, 0], opacity: 0.25 }))
      .toEqual([25, 100, 150]);
  });
});

describe('toHaloOpacity', () => {
  const haloMiddle = (LED_ICON.radius + LED_ICON.haloRadius) / 2;

  it('starts at the opacity of the halo on the edge of the LED', () => {
    expect(toHaloOpacity(LED_ICON.radius)).toBe(LED_ICON.haloOpacity);
  });

  it('fades out fast: a quarter of it halfway across the halo', () => {
    expect(toHaloOpacity(haloMiddle)).toBeCloseTo(LED_ICON.haloOpacity / 4);
  });

  it('fades out the farther from the LED', () => {
    expect(toHaloOpacity(haloMiddle)).toBeGreaterThan(toHaloOpacity(haloMiddle + 0.05));
  });

  it.each([
    ['the center of the LED', 0],
    ['inside the LED', LED_ICON.radius / 2],
    ['the edge of the halo', LED_ICON.haloRadius],
    ['past the halo', LED_ICON.haloRadius + 0.1],
    ['a negative distance', -1],
    ['NaN', Number.NaN],
    ['undefined', undefined]
  ])('gives no halo at %s', (_case, distance) => {
    expect(toHaloOpacity(distance)).toBe(0);
  });
});

describe('drawBrandIcon', () => {
  const image = drawBrandIcon(ICON_SIZES[0]);

  it('fills a square of the size', () => {
    expect(image.width).toBe(ICON_SIZES[0]);
    expect(image.height).toBe(ICON_SIZES[0]);
    expect(image.pixels).toHaveLength(ICON_SIZES[0] ** 2 * RGB_CHANNELS);
  });

  it.each([
    [
      'the corners with the background',
      [[0, 0], [0.99, 0], [0, 0.99], [0.99, 0.99]],
      ICON_BACKGROUND_RGB
    ],
    ['the edges with the background', [[0.5, 0.05], [0.05, 0.5]], ICON_BACKGROUND_RGB],
    ['the LED with the accent', [[0.5, 0.5], [0.5, 0.35], [0.62, 0.62]], ICON_LED_RGB]
  ])('paints %s', (_case, points, color) => {
    points.forEach(([x, y]) => {
      expect(readPixel({ image, x, y })).toEqual(color);
    });
  });

  it('lights the background around the LED with its halo, dimmer the farther', () => {
    const [, nearGreen] = readPixel({ image, x: 0.5, y: 0.75 });
    const [, farGreen] = readPixel({ image, x: 0.5, y: 0.85 });

    expect(nearGreen).toBeGreaterThan(farGreen);
    expect(farGreen).toBeGreaterThan(ICON_BACKGROUND_RGB[GREEN_CHANNEL]);
    expect(nearGreen).toBeLessThan(ICON_LED_RGB[GREEN_CHANNEL]);
  });

  it('blends the pixels that the edge of the LED crosses', () => {
    // The left edge of the LED, at 30% of 192 pixels, crosses the 58th column
    const [, green] = readPixel({ image, x: 0.3, y: 0.5 });
    const [, haloGreen] = blendColors({
      base: ICON_BACKGROUND_RGB,
      overlay: ICON_LED_RGB,
      opacity: LED_ICON.haloOpacity
    });

    expect(green).toBeGreaterThan(haloGreen);
    expect(green).toBeLessThan(ICON_LED_RGB[GREEN_CHANNEL]);
  });

  it('draws a one-pixel icon', () => {
    expect(drawBrandIcon(1).pixels).toHaveLength(RGB_CHANNELS);
  });

  it.each([0, -192, 1.5, Number.NaN, '192', undefined, null])('refuses a size of %s', size => {
    expect(() => drawBrandIcon(size)).toThrow(RangeError);
  });

  it('keeps the LED and its halo inside the zone that launchers never crop', () => {
    const centerOffset = Math.hypot(LED_ICON.centerX - 0.5, LED_ICON.centerY - 0.5);

    expect(centerOffset + LED_ICON.haloRadius).toBeLessThanOrEqual(SAFE_ZONE_RADIUS);
    expect(LED_ICON.radius).toBeLessThan(LED_ICON.haloRadius);
  });
});

describe('toIconFileName', () => {
  it.each(ICON_SIZES)('names the %i px icon after its size', size => {
    expect(toIconFileName(size)).toBe(`icon-${size}.png`);
  });
});

describe('the install icons of the site', () => {
  const manifest = JSON.parse(readProjectFile({ relativePath: MANIFEST_PATH, encoding: 'utf8' }));
  const tokens = readProjectFile({ relativePath: TOKENS_PATH, encoding: 'utf8' });

  it.each(ICON_SIZES)('holds the %i px icon that icons.mjs draws', size => {
    const decoded = decodePng(readProjectFile({
      relativePath: `${PUBLIC_PATH}${toIconFileName(size)}`
    }));
    const drawn = drawBrandIcon(size);

    expect(decoded.width, GENERATE_HINT).toBe(size);
    expect(decoded.height, GENERATE_HINT).toBe(size);
    // A byte comparison: toEqual on the 786,432 values of the 512 px icon takes over a second
    expect(decoded.pixels.equals(drawn.pixels), GENERATE_HINT).toBe(true);
  });

  it.each(ICON_SIZES)('lists the %i px icon in the manifest', size => {
    expect(manifest.icons).toContainEqual({
      src: toIconFileName(size),
      sizes: `${size}x${size}`,
      type: 'image/png'
    });
  });

  it('gives the manifest the page color of the dark theme', () => {
    expect(manifest.theme_color).toBe(ICON_BACKGROUND_COLOR);
    expect(manifest.background_color).toBe(ICON_BACKGROUND_COLOR);
  });

  it.each([
    ['--pb-bg', ICON_BACKGROUND_COLOR, ICON_BACKGROUND_RGB],
    ['--pb-accent', ICON_LED_COLOR, ICON_LED_RGB]
  ])('paints with the %s color of the design tokens', (token, color, rgb) => {
    expect(toHexColor(rgb)).toBe(color);
    expect(tokens).toContain(`${token}: ${color};`);
  });
});

describe('the tab and home screen icons of the site', () => {
  const manifest = JSON.parse(readProjectFile({ relativePath: MANIFEST_PATH, encoding: 'utf8' }));
  // The tests run in jsdom, which gives them the DOMParser of a browser
  const page = new globalThis.DOMParser().parseFromString(
    readProjectFile({ relativePath: PAGE_PATH, encoding: 'utf8' }),
    'text/html'
  );
  const favicon = decodeIco(readProjectFile({
    relativePath: `${PUBLIC_PATH}${FAVICON_FILE_NAME}`
  }));
  const faviconSizes = toSizesAttribute(FAVICON_SIZES);

  it('holds in the tab icon one image per size, as icons.mjs draws it', () => {
    expect(favicon.images.map(image => image.width), GENERATE_HINT).toEqual(FAVICON_SIZES);
    favicon.images.forEach((image, index) => {
      const decoded = decodePng(image.png);

      expect(decoded.height, GENERATE_HINT).toBe(FAVICON_SIZES[index]);
      expect(decoded.pixels.equals(drawBrandIcon(FAVICON_SIZES[index]).pixels), GENERATE_HINT)
        .toBe(true);
    });
  });

  it('holds the home screen icon of iOS that icons.mjs draws', () => {
    const decoded = decodePng(readProjectFile({
      relativePath: `${PUBLIC_PATH}${APPLE_TOUCH_ICON_FILE_NAME}`
    }));

    expect(decoded.width, GENERATE_HINT).toBe(APPLE_TOUCH_ICON_SIZE);
    expect(decoded.pixels.equals(drawBrandIcon(APPLE_TOUCH_ICON_SIZE).pixels), GENERATE_HINT)
      .toBe(true);
  });

  it('links the tab icon in the page, with its sizes', () => {
    const links = page.head.querySelectorAll('link[rel~="icon"]');

    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe(`/${FAVICON_FILE_NAME}`);
    expect(links[0].getAttribute('sizes')).toBe(faviconSizes);
  });

  it('links the home screen icon of iOS in the page, with its size', () => {
    const link = page.head.querySelector('link[rel="apple-touch-icon"]');

    expect(link?.getAttribute('href')).toBe(`/${APPLE_TOUCH_ICON_FILE_NAME}`);
    expect(link?.getAttribute('sizes')).toBe(toSizesAttribute([APPLE_TOUCH_ICON_SIZE]));
  });

  it('lists the sizes of the tab icon in the manifest', () => {
    expect(manifest.icons).toContainEqual({
      src: FAVICON_FILE_NAME,
      sizes: faviconSizes,
      type: 'image/x-icon'
    });
  });
});
