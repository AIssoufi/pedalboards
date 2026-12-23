// Dependencies
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';

// The site sells nothing, since the plugins belong to others: it calls itself a catalogue
const SITE_DESCRIPTION = 'A catalogue of audio plugins: browse and search effect plugins, each '
  + 'shown as its pedal.';
const PREVIEW_IMAGE_PATH = '../public/social-preview.jpg';
// The text of the designer's decision #421, which describes what the capture shows
const PREVIEW_IMAGE_ALT = 'The catalogue of Pedalboards in its dark theme: the logo, a search bar, '
  + 'category filters and plugins shown as effect pedals';

// The marker that opens every JPEG, then the signature: that marker and the prefix of the next one
const START_OF_IMAGE = [0xFF, 0xD8];
const JPEG_SIGNATURE = [...START_OF_IMAGE, 0xFF];
// A segment is 0xFF, its marker, then its length on two bytes, which counts itself and its data
const SEGMENT_MARKER_BYTES = 2;
// The start-of-frame markers hold the size of the image: 0xC0 to 0xCF, save the three markers of
// that range that start no frame (DHT, JPG and DAC)
const FIRST_FRAME_MARKER = 0xC0;
const LAST_FRAME_MARKER = 0xCF;
const NON_FRAME_MARKERS = [0xC4, 0xC8, 0xCC];
// The data of a frame starts with the sample precision on one byte, then the height and the width
const FRAME_HEIGHT_OFFSET = 5;
const FRAME_WIDTH_OFFSET = 7;
const FRAME_HEADER_BYTES = 9;

// The segments of the tests of readJpegSize. A baseline frame of 3 x 2 pixels: 0xFFC0, length 17,
// precision 8, height 2, width 3
const FRAME = [0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0x02, 0x00, 0x03];
// A JFIF segment of 16 bytes, which comes before the frame in most files
const JFIF = [0xFF, 0xE0, 0x00, 0x10, ...new Array(14).fill(0)];
// A Huffman table segment, whose marker 0xC4 sits in the range of the frames
const HUFFMAN_TABLE = [0xFF, 0xC4, 0x00, 0x04, 0x00, 0x00];
const PNG_SIGNATURE = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

// The paths stay variables: Vite rewrites `new URL` around a literal path into the URL of an asset
const readProjectFile = relativePath => (
  readFileSync(new URL(relativePath, import.meta.url), 'utf8')
);

const readProjectBytes = relativePath => readFileSync(new URL(relativePath, import.meta.url));

const hasJpegSignature = bytes => JPEG_SIGNATURE.every((byte, index) => bytes[index] === byte);

const isFrameMarker = marker => {
  const isInFrameRange = marker >= FIRST_FRAME_MARKER && marker <= LAST_FRAME_MARKER;

  return isInFrameRange && !NON_FRAME_MARKERS.includes(marker);
};

/**
 * Reads the size of a JPEG from its first start-of-frame segment, skipping the segments before it.
 *
 * @param {Buffer} bytes - The content of the file.
 * @returns {{ width: number, height: number } | undefined} The size in pixels, or undefined when
 *   the bytes are no JPEG or hold no frame.
 */
const readJpegSize = bytes => {
  if (!hasJpegSignature(bytes)) {
    return undefined;
  }

  let offset = START_OF_IMAGE.length;

  while (offset + FRAME_HEADER_BYTES <= bytes.length) {
    if (isFrameMarker(bytes[offset + 1])) {
      return {
        width: bytes.readUInt16BE(offset + FRAME_WIDTH_OFFSET),
        height: bytes.readUInt16BE(offset + FRAME_HEIGHT_OFFSET)
      };
    }

    offset += SEGMENT_MARKER_BYTES + bytes.readUInt16BE(offset + SEGMENT_MARKER_BYTES);
  }

  return undefined;
};

describe('the name of the site', () => {
  it('titles the page Pedalboards', () => {
    expect(readProjectFile('../index.html')).toContain('<title>Pedalboards</title>');
  });

  it('names the installed app Pedalboards, in full and in short', () => {
    const manifest = JSON.parse(readProjectFile('../public/manifest.json'));

    expect(manifest.name).toBe('Pedalboards');
    expect(manifest.short_name).toBe('Pedalboards');
  });
});

describe('the link preview of the site', () => {
  const page = new DOMParser().parseFromString(readProjectFile('../index.html'), 'text/html');
  const readMeta = selector => page.head.querySelector(selector)?.getAttribute('content');

  it.each([
    ['search engines', 'meta[name="description"]'],
    ['link previews', 'meta[property="og:description"]']
  ])('describes the site as a catalogue for %s', (_reader, selector) => {
    expect(readMeta(selector)).toBe(SITE_DESCRIPTION);
  });

  it.each([
    ['meta[property="og:type"]', 'website'],
    ['meta[property="og:site_name"]', 'Pedalboards'],
    ['meta[property="og:title"]', 'Pedalboards'],
    ['meta[property="og:image"]', 'https://pedalboards.issoufi.fr/social-preview.jpg'],
    ['meta[property="og:image:width"]', '1200'],
    ['meta[property="og:image:height"]', '630'],
    ['meta[name="twitter:card"]', 'summary_large_image']
  ])('sets %s to %s', (selector, expected) => {
    expect(readMeta(selector)).toBe(expected);
  });

  it('declares no og:url, so a preview cites the shared link rather than the home page', () => {
    expect(page.head.querySelectorAll('meta[property="og:url"]')).toHaveLength(0);
  });

  it('describes the preview image, a capture of the catalogue, for screen readers', () => {
    expect(readMeta('meta[property="og:image:alt"]')).toBe(PREVIEW_IMAGE_ALT);
  });

  it('ships the preview image that the tags name, at the size they declare', () => {
    const image = readProjectBytes(PREVIEW_IMAGE_PATH);

    expect(readJpegSize(image)).toEqual({
      width: Number(readMeta('meta[property="og:image:width"]')),
      height: Number(readMeta('meta[property="og:image:height"]'))
    });
  });
});

describe('readJpegSize, which reads the size of the preview image', () => {
  it('reads the width and the height of the frame', () => {
    expect(readJpegSize(Buffer.from([...START_OF_IMAGE, ...FRAME]))).toEqual({ width: 3, height: 2 });
  });

  it('skips the segments that come before the frame', () => {
    const bytes = Buffer.from([...START_OF_IMAGE, ...JFIF, ...HUFFMAN_TABLE, ...FRAME]);

    expect(readJpegSize(bytes)).toEqual({ width: 3, height: 2 });
  });

  it.each([
    ['empty bytes', []],
    ['a PNG', [...PNG_SIGNATURE, ...FRAME]],
    ['a JPEG without a frame', [...START_OF_IMAGE, ...JFIF]],
    ['a JPEG cut inside its frame', [...START_OF_IMAGE, ...FRAME.slice(0, -1)]]
  ])('reads no size from %s', (_name, bytes) => {
    expect(readJpegSize(Buffer.from(bytes))).toBeUndefined();
  });
});
