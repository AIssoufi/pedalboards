/** Folder of the scripts of the production build, written by `vite build` */
export const BUILD_ASSETS_URL = new URL('../build/assets/', import.meta.url);

/** Extension of the script files of the build */
export const SCRIPT_EXTENSION = '.js';

/** Extension of the stylesheets of the build */
export const STYLE_EXTENSION = '.css';

/**
 * Texts that the stylesheets may not hold: a data: URL, such as a font that Vite inlines, which
 * the Content Security Policy of public/_headers refuses
 */
export const CSP_REFUSED_STYLE_MARKERS = ['data:'];

/** Texts that only development code holds: none of them may ship to visitors */
export const DEVELOPMENT_ONLY_MARKERS = [
  // The checks that Redux Toolkit runs in development only: the messages of its immutability and
  // serializability middlewares, which the production build of the store leaves out
  'A state mutation was detected',
  'A non-serializable value was detected'
];

/** Headers file of the production build, which `vite build` copies from `public/` */
export const BUILD_HEADERS_URL = new URL('../build/_headers', import.meta.url);

/** Headers that each path pattern of the headers file must set, for Cloudflare Pages to send */
export const REQUIRED_HEADERS = [
  {
    pattern: '/*',
    headers: [
      'Strict-Transport-Security',
      'X-Frame-Options',
      'Permissions-Policy',
      // The enforcing policy: Content-Security-Policy-Report-Only, which blocks nothing, does not
      // count
      'Content-Security-Policy'
    ]
  },
  // The long cache of the files that Vite names after a hash of their content
  { pattern: '/assets/*', headers: ['Cache-Control'] }
];

/** Indentation that starts the header lines of a rule in a headers file */
export const INDENTED_LINE = /^\s/;

/** Plugins that seed the database, and so the plugin pages that the site serves */
export const SEED_DATA_URL = new URL(
  '../../pedalboards-core-service/data/plugins.json',
  import.meta.url
);

/** Sitemap of the site, written by generate-sitemap.mjs and copied to the build by Vite */
export const SITEMAP_URL = new URL('../public/sitemap.xml', import.meta.url);

/** Path of the sitemap on the site */
export const SITEMAP_PATHNAME = '/sitemap.xml';

/** XML namespace of the sitemap protocol */
export const SITEMAP_NAMESPACE = 'http://www.sitemaps.org/schemas/sitemap/0.9';

/** Folder of the icons, written by generate-icons.mjs and copied to the build by Vite */
export const ICONS_FOLDER_URL = new URL('../public/', import.meta.url);

/** Widths, and heights, of the square install icons, in pixels */
export const ICON_SIZES = [192, 512];

/** File of the tab icon, at the address that browsers and other clients ask for by default */
export const FAVICON_FILE_NAME = 'favicon.ico';

/**
 * Sides of the images that the tab icon holds, in pixels: 16 for a tab, 32 for a tab on a
 * high-density screen, 48 for the shortcuts of Windows
 */
export const FAVICON_SIZES = [16, 32, 48];

/** File of the home screen icon of iOS, at the address that iOS asks for by default */
export const APPLE_TOUCH_ICON_FILE_NAME = 'apple-touch-icon.png';

/** Side of the home screen icon of iOS, in pixels: the size of the iPhones with a 3x screen */
export const APPLE_TOUCH_ICON_SIZE = 180;

/**
 * Page color of the dark theme, `--pb-bg` of src/styles/tokens.css: the background of the icons,
 * the theme and background colors of the manifest, and the `theme-color` of index.html in the dark
 * theme
 */
export const ICON_BACKGROUND_COLOR = '#0C0C0E';

/** Red, green and blue of the background of the icons, from 0 to 255 */
export const ICON_BACKGROUND_RGB = [0x0c, 0x0c, 0x0e];

/** Accent color of the site, `--pb-accent` of src/styles/tokens.css: the LED of the icons */
export const ICON_LED_COLOR = '#FFB224';

/** Red, green and blue of the LED of the icons, from 0 to 255 */
export const ICON_LED_RGB = [0xff, 0xb2, 0x24];

/**
 * The lit LED of the icons, as the amber dot of the logo in the header: a disc at the center and
 * a halo of its color that fades out over the background. Distances are fractions of the icon
 * side. The halo stays inside the central circle of 40% radius, which a launcher that crops icons
 * to its own shape keeps, and starts at the opacity of `--pb-accent-glow`.
 */
export const LED_ICON = {
  centerX: 0.5,
  centerY: 0.5,
  radius: 0.2,
  haloRadius: 0.4,
  haloOpacity: 0.6
};

/** Power of the fade of the halo: 2 dims it fast near the LED, as the glow of a light does */
export const HALO_FALLOFF_EXPONENT = 2;

/** Channels of a pixel of the icons: red, green and blue */
export const RGB_CHANNELS = 3;

/** Bytes that open every PNG file */
export const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Bytes of a PNG number: the length and the checksum of a chunk, or a side of an image */
export const UINT32_BYTES = 4;

/** Bytes of the four-letter type of a PNG chunk */
export const CHUNK_TYPE_BYTES = 4;

/** Bytes of the header of an ICO file: a reserved zero, the type and the number of images */
export const ICO_HEADER_BYTES = 6;

/** Bytes of the entry that describes each image in the directory of an ICO file */
export const ICO_ENTRY_BYTES = 16;

/** Type of an ICO file in its header: 1 for an icon, 2 for a cursor */
export const ICO_ICON_TYPE = 1;

/** Largest side of an image in an ICO file, which stores 256 as 0 on its one byte */
export const ICO_MAX_SIDE = 256;

/** Color planes of an image in an ICO file, always 1 */
export const ICO_COLOR_PLANES = 1;

/** Bits per pixel that the entry of an image declares: the 8-bit red, green and blue of png.mjs */
export const ICO_BITS_PER_PIXEL = 24;

/** Bits per channel of a pixel: one byte each */
export const BIT_DEPTH = 8;

/** PNG color type of an opaque image with red, green and blue channels */
export const RGB_COLOR_TYPE = 2;

/** Compression method of the PNG header: deflate, the only one the format defines */
export const DEFLATE_COMPRESSION = 0;

/** Filter method of the PNG header: adaptive filtering, the only one the format defines */
export const ADAPTIVE_FILTERING = 0;

/** Interlace method of the PNG header: the rows are stored in order */
export const NO_INTERLACE = 0;

/** Filter byte that starts each row of pixels: the row is stored as it is */
export const NO_FILTER = 0;

/** Highest compression of zlib: the icons are written once and downloaded often */
export const COMPRESSION_LEVEL = 9;

/**
 * Samples per pixel along each axis: the icons blend 4 × 4 samples per pixel to smooth the edge of
 * the LED
 */
export const SAMPLES_PER_AXIS = 4;
