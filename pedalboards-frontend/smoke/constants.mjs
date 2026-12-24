/** Status of the answers of the fixture API. */
export const STATUS = Object.freeze({
  OK: 200, BAD_REQUEST: 400, NOT_FOUND: 404, NOT_IMPLEMENTED: 501
});

/** Key of the board in the storage of the browser. */
export const BOARD_STORAGE_KEY = 'pb-board';

/** Route of the session, whose answer is null for a visitor signed out, as Better Auth gives it. */
export const SESSION_PATHNAME = '/api/auth/get-session';

/** Route of the brands and the categories of the plugins, each with its number of plugins. */
export const FACETS_PATHNAME = '/api/facets';

/** Route of a page of plugins. */
export const PLUGINS_PATHNAME = '/api/plugins';

/** Route of one plugin, whose id is the encoded last segment. */
export const PLUGIN_PATHNAME_PATTERN = /^\/api\/plugin\/([^/]+)$/;

/**
 * Path of the script of the chunk that holds the details of a plugin, which Vite names after
 * their folder and the 8 characters of its hash.
 */
export const DETAILS_CHUNK_PATHNAME_PATTERN = /^\/assets\/pedalboard-details-[\w-]{8}\.js$/;

/** Parameter of the API that holds the searched text of a field, as `filterby[name]`. */
export const SEARCH_PARAM_PATTERN = /^filterby\[(\w+)\]$/;

/** Parameters of the API that list the plugins of some systems, brands, categories or ids. */
export const FACET_PARAMS = Object.freeze({
  SYSTEM: 'system', BRAND: 'brand', CATEGORY: 'category', ID: 'id'
});

/** Parameters of the API that pick a page of plugins. */
export const PAGE_PARAMS = Object.freeze({ PAGE: 'page', PAGE_SIZE: 'pagesize' });

/** Page read when the request gives no valid page, the first one, as the API does. */
export const DEFAULT_PAGE = 1;

/** Number of plugins per page when the request gives no valid number, as the API does. */
export const DEFAULT_PAGE_SIZE = 10;

/** Most plugins that the API answers on one page. */
export const MAX_PAGE_SIZE = 100;

/** Messages of the API, which the frontend does not read but which keep the answers faithful. */
export const MESSAGES = Object.freeze({
  FACETS_FOUND: 'plugin facets',
  PLUGINS_FOUND: 'plugins found',
  PLUGIN_FOUND: 'plugin details',
  PLUGIN_NOT_FOUND: 'plugin not found',
  BAD_URL: 'not a URL'
});

/** Size of the picture answered for a URL that no fixture plugin names, in CSS pixels. */
export const DEFAULT_PICTURE_SIZE = Object.freeze({ width: 200, height: 320 });

/** Fill of the pictures answered in place of the screenshots of the pedals. */
export const PICTURE_FILL = 'gray';

/** Start of the path of every route of the API, on the origin of the site or of the live site. */
export const API_PATH_PREFIX = '/api/';

/**
 * Headers of every answer of the fixture API. The build calls the API on the origin of the live
 * site, so the browser reads the answer only if it allows the origin of the preview server.
 */
export const API_HEADERS = Object.freeze({ 'access-control-allow-origin': '*' });

/** Type of the pictures answered in place of the screenshots of the pedals. */
export const PICTURE_CONTENT_TYPE = 'image/svg+xml';

/** Most elements that the message of a sideways scroll names, the first ones that stick out. */
export const MAX_OVERFLOWING_ELEMENTS = 5;

/** Port that asks the system for any free port. */
export const ANY_FREE_PORT = 0;

/** Host of the preview server, and of the probe that looks for a free port. */
export const PREVIEW_HOST = '127.0.0.1';

/** Error of a request to another site than the preview server, which the smoke test refuses. */
export const OUTSIDE_REQUEST_ERROR = 'Request refused, to another site';

/** Type that Playwright gives the request of a page, in a tab or in a frame. */
export const PAGE_RESOURCE_TYPE = 'document';

/**
 * Pieces of a path pattern of a headers file that match more than themselves, kept by `split`:
 * the splat and the placeholders.
 */
export const HEADERS_PATTERN_TOKEN = /(\*|:[A-Za-z]\w*)/;

/** Splat of a path pattern of a headers file, which matches any text, slashes included. */
export const SPLAT = '*';

/** Placeholder of a path pattern of a headers file, such as `:id`, which matches one segment. */
export const PLACEHOLDER = /^:[A-Za-z]\w*$/;

/** Regular expression sources of the splat and of a placeholder. */
export const PATTERN_TOKEN_SOURCES = Object.freeze({ SPLAT: '.*', PLACEHOLDER: '[^/]+' });

/**
 * Separator of the values of a header that several rules of a headers file set, which Cloudflare
 * Pages joins with a comma.
 */
export const JOINED_VALUES_SEPARATOR = ', ';

/** Color that `getComputedStyle` gives: `rgb(12, 12, 14)`, or `rgba(255, 178, 36, 0.08)`. */
export const COMPUTED_COLOR_PATTERN = /^rgba?\((\d+(?:\.\d+)?), (\d+(?:\.\d+)?), (\d+(?:\.\d+)?)(?:, (\d+(?:\.\d+)?))?\)$/;

/** Highest value of the red, the green and the blue of a color. */
export const CHANNEL_MAX = 255;

/** Opacity of a color that hides what is under it. */
export const OPAQUE = 1;

/** Color that browsers draw under a page without a background, white. */
export const PAGE_CANVAS_COLOR = Object.freeze([CHANNEL_MAX, CHANNEL_MAX, CHANNEL_MAX]);

/**
 * How WCAG 2.2 turns a channel, from 0 to 1, into light: divided up to MAX, raised to a power
 * above it.
 */
export const LINEAR_CHANNEL = Object.freeze({
  MAX: 0.04045, DIVISOR: 12.92, OFFSET: 0.055, EXPONENT: 2.4
});

/** Share of the red, the green and the blue in the luminance of a color, in WCAG 2.2. */
export const LUMINANCE_WEIGHTS = Object.freeze([0.2126, 0.7152, 0.0722]);

/** Light that the screen reflects, which WCAG 2.2 adds to both luminances of a contrast. */
export const CONTRAST_FLARE = 0.05;

/** Lowest contrast of a text of normal size with its background, in WCAG 2.2, level AA. */
export const MIN_TEXT_CONTRAST = 4.5;
