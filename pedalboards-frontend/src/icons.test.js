// Dependencies
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';

// Constants
import { THEME, THEME_COLOR } from './utils/theme/constants';

/** Folder of the logo package of the designer, which holds every icon of the site */
const LOGO_PACKAGE_PATH = '../../docs/design/logo/';
const PUBLIC_PATH = '../public/';
const PAGE_PATH = '../index.html';
const MANIFEST_PATH = '../public/manifest.json';

/** Each icon of public/, and the file of the logo package that it copies */
const ICON_SOURCES = [
  { fileName: 'favicon.svg', source: 'svg/favicon.svg' },
  { fileName: 'favicon.ico', source: 'favicon.ico' },
  { fileName: 'apple-touch-icon.png', source: 'png/apple-touch-icon.png' },
  { fileName: 'icon-192.png', source: 'png/icon-192.png' },
  { fileName: 'icon-512.png', source: 'png/icon-512.png' },
  { fileName: 'icon-maskable-512.png', source: 'png/icon-maskable-512.png' }
];

/** The home screen and install icons, which a launcher shows on a square of its own */
const OPAQUE_ICON_FILE_NAMES = [
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png'
];

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
// The header chunk comes first in a PNG file: its width, its height, then its bit depth and color
// type, at these offsets of the file
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;
const PNG_COLOR_TYPE_OFFSET = 25;
// PNG color type of red, green and blue without an alpha channel: an opaque image
const PNG_OPAQUE_COLOR_TYPE = 2;

// An ICO file starts with a zero, its type and the number of its images, on two bytes each, then
// describes each image on 16 bytes, which start with its width and height on one byte each
const ICO_TYPE_OFFSET = 2;
const ICO_COUNT_OFFSET = 4;
const ICO_HEADER_BYTES = 6;
const ICO_ENTRY_BYTES = 16;
const ICO_ICON_TYPE = 1;
// The one byte of a side stores 256 as 0
const ICO_MAX_SIDE = 256;

const ICO_MIME_TYPE = 'image/x-icon';
const PNG_MIME_TYPE = 'image/png';
const SVG_MIME_TYPE = 'image/svg+xml';

// The path stays a variable: Vite rewrites `new URL` around a literal path into the URL of an asset
const readProjectFile = ({ relativePath, encoding }) => (
  readFileSync(new URL(relativePath, import.meta.url), encoding)
);

const readPublicFile = fileName => readProjectFile({ relativePath: `${PUBLIC_PATH}${fileName}` });

// The sizes of an image as the `sizes` attribute and the manifest write them: '192x192'
const toSizes = ({ width, height }) => `${width}x${height}`;

/**
 * Reads the size and the color type of a PNG file from its header.
 *
 * @param {Buffer} bytes - The file.
 * @returns {{ width: number, height: number, colorType: number } | null} Null when the bytes are
 *   not a PNG file, or stop before the color type.
 */
const readPngHeader = bytes => {
  const hasSignature = bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE);
  const holdsColorType = bytes.length > PNG_COLOR_TYPE_OFFSET;

  if (!hasSignature || !holdsColorType) {
    return null;
  }

  return {
    width: bytes.readUInt32BE(PNG_WIDTH_OFFSET),
    height: bytes.readUInt32BE(PNG_HEIGHT_OFFSET),
    colorType: bytes[PNG_COLOR_TYPE_OFFSET]
  };
};

/**
 * Reads the sizes of the images that an ICO file holds, from its directory.
 *
 * @param {Buffer} bytes - The file.
 * @returns {string[] | null} One size per image, in the order of the file, such as '16x16'; null
 *   when the bytes are not an icon file, or stop before the end of its directory.
 */
const readIcoSizes = bytes => {
  const holdsHeader = bytes.length >= ICO_HEADER_BYTES;
  const isIcon = holdsHeader
    && bytes.readUInt16LE(0) === 0
    && bytes.readUInt16LE(ICO_TYPE_OFFSET) === ICO_ICON_TYPE;

  if (!isIcon) {
    return null;
  }

  const imageCount = bytes.readUInt16LE(ICO_COUNT_OFFSET);
  const holdsDirectory = bytes.length >= ICO_HEADER_BYTES + imageCount * ICO_ENTRY_BYTES;

  if (!holdsDirectory) {
    return null;
  }

  return Array.from({ length: imageCount }, (_entry, index) => {
    const offset = ICO_HEADER_BYTES + index * ICO_ENTRY_BYTES;

    return toSizes({
      width: bytes[offset] || ICO_MAX_SIDE,
      height: bytes[offset + 1] || ICO_MAX_SIDE
    });
  });
};

/**
 * Reads the sizes of an icon file as its link or its manifest entry should give them.
 *
 * @param {string} fileName - Name of the file in public/.
 * @returns {string | undefined} Such as '16x16 32x32', or undefined for another kind of file.
 */
const readIconSizes = fileName => {
  const bytes = readPublicFile(fileName);
  const pngHeader = readPngHeader(bytes);

  return pngHeader ? toSizes(pngHeader) : readIcoSizes(bytes)?.join(' ');
};

describe('readPngHeader', () => {
  it('reads the size and the color type of a PNG file', () => {
    expect(readPngHeader(readPublicFile('icon-192.png'))).toEqual({
      width: 192,
      height: 192,
      colorType: PNG_OPAQUE_COLOR_TYPE
    });
  });

  it('reads a header that stops right after the color type', () => {
    const header = readPublicFile('icon-192.png').subarray(0, PNG_COLOR_TYPE_OFFSET + 1);

    expect(readPngHeader(header)?.colorType).toBe(PNG_OPAQUE_COLOR_TYPE);
  });

  it.each([
    ['empty bytes', Buffer.alloc(0)],
    ['the signature alone', PNG_SIGNATURE],
    [
      'a header cut before the color type',
      readPublicFile('icon-192.png').subarray(0, PNG_COLOR_TYPE_OFFSET)
    ],
    ['an ICO file', readPublicFile('favicon.ico')],
    ['an SVG file', readPublicFile('favicon.svg')]
  ])('gives null for %s', (_case, bytes) => {
    expect(readPngHeader(bytes)).toBeNull();
  });
});

describe('readIcoSizes', () => {
  // A directory of one image, whose sides are written 0
  const largestIcon = Buffer.from([0, 0, 1, 0, 1, 0, 0, 0, ...new Array(14).fill(0)]);

  it('reads the size of each image of an ICO file, in its order', () => {
    expect(readIcoSizes(readPublicFile('favicon.ico'))).toEqual(['16x16', '32x32', '48x48']);
  });

  it('reads a side written 0 as 256 px', () => {
    expect(readIcoSizes(largestIcon)).toEqual(['256x256']);
  });

  it('gives no size for a file of no image', () => {
    expect(readIcoSizes(Buffer.from([0, 0, 1, 0, 0, 0]))).toEqual([]);
  });

  it.each([
    ['empty bytes', Buffer.alloc(0)],
    ['a header cut short', Buffer.from([0, 0, 1])],
    ['a cursor file', Buffer.from([0, 0, 2, 0, 0, 0])],
    ['a directory cut short', largestIcon.subarray(0, ICO_HEADER_BYTES + 1)],
    ['a PNG file', readPublicFile('icon-192.png')]
  ])('gives null for %s', (_case, bytes) => {
    expect(readIcoSizes(bytes)).toBeNull();
  });
});

describe('the icons of the site', () => {
  const manifest = JSON.parse(readProjectFile({ relativePath: MANIFEST_PATH, encoding: 'utf8' }));
  // The tests run in jsdom, which gives them the DOMParser of a browser
  const page = new globalThis.DOMParser().parseFromString(
    readProjectFile({ relativePath: PAGE_PATH, encoding: 'utf8' }),
    'text/html'
  );

  it.each(ICON_SOURCES)('copies $fileName from the logo package', ({ fileName, source }) => {
    const packageFile = readProjectFile({ relativePath: `${LOGO_PACKAGE_PATH}${source}` });

    expect(
      readPublicFile(fileName).equals(packageFile),
      `copy docs/design/logo/${source} to public/${fileName}`
    ).toBe(true);
  });

  it('links the SVG tab icon before the ICO one, which browsers without SVG take', () => {
    const links = [...page.head.querySelectorAll('link[rel~="icon"]')];

    expect(links.map(link => link.getAttribute('href'))).toEqual(['/favicon.svg', '/favicon.ico']);
    expect(links[0].getAttribute('type')).toBe(SVG_MIME_TYPE);
  });

  it('gives the ICO tab icon the sizes it holds, for Chrome to prefer the SVG', () => {
    const link = page.head.querySelector('link[rel~="icon"][href="/favicon.ico"]');

    expect(link?.getAttribute('sizes')).toBe('16x16 32x32 48x48');
    expect(link?.getAttribute('sizes')).toBe(readIconSizes('favicon.ico'));
  });

  it('links the home screen icon of iOS, with its size', () => {
    const link = page.head.querySelector('link[rel="apple-touch-icon"]');

    expect(link?.getAttribute('href')).toBe('/apple-touch-icon.png');
    expect(link?.getAttribute('sizes')).toBe('180x180');
    expect(link?.getAttribute('sizes')).toBe(readIconSizes('apple-touch-icon.png'));
  });

  it('lists the tab icon, the install icons and the maskable one in the manifest', () => {
    expect(manifest.icons).toEqual([
      { src: 'favicon.ico', sizes: '16x16 32x32 48x48', type: ICO_MIME_TYPE },
      { src: 'icon-192.png', sizes: '192x192', type: PNG_MIME_TYPE },
      { src: 'icon-512.png', sizes: '512x512', type: PNG_MIME_TYPE },
      { src: 'icon-maskable-512.png', sizes: '512x512', type: PNG_MIME_TYPE, purpose: 'maskable' }
    ]);
  });

  it('gives each icon of the manifest the sizes of its file', () => {
    manifest.icons.forEach(({ src, sizes }) => {
      expect(readIconSizes(src), src).toBe(sizes);
    });
  });

  it.each(OPAQUE_ICON_FILE_NAMES)('paints every pixel of %s', fileName => {
    // iOS fills the transparent pixels of a home screen icon with black, and a launcher crops a
    // maskable icon to its own shape: both need an opaque image
    expect(readPngHeader(readPublicFile(fileName))?.colorType).toBe(PNG_OPAQUE_COLOR_TYPE);
  });

  it('opens the installed app on the page color of the dark theme', () => {
    expect(manifest.background_color).toBe(THEME_COLOR[THEME.DARK]);
  });
});
