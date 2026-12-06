/** Custom property of the screenshot holding its height from the API, which reserves its box. */
export const SCREENSHOT_HEIGHT_PROPERTY = '--screenshot-height';

/** Custom property of the screenshot holding its ratio from the API, which scales its box. */
export const SCREENSHOT_RATIO_PROPERTY = '--screenshot-ratio';

/** Starts the version of the plugin, such as `v1:9.24-9`. */
export const VERSION_PREFIX = 'v';

/** Text of the link that reports the plugin: decision P10 of the accounts package */
export const REPORT_TEXT = 'Report this plugin';

/** Names the list of the categories of the plugin. */
export const CATEGORIES_LABEL = 'Categories';

/** Blank line between two paragraphs of a description. */
export const PARAGRAPH_BREAK_PATTERN = /\n\s*\n/;

/** Line or paragraph of a description that only names its source, such as `source: http://...`. */
export const SOURCE_LINE_PATTERN = /^source:\s*https?:\/\/\S+$/i;

/** URL in a description. */
export const URL_PATTERN = /https?:\/\/[^\s<>"]+/g;

/** Punctuation that ends the sentence of a URL rather than the URL itself. */
export const TRAILING_PUNCTUATION_PATTERN = /[.,;:!?)\]'"]+$/;

/** Protocols of a source that the page links to. */
export const SOURCE_PROTOCOLS = ['http:', 'https:'];

/** Start of a host that its link text leaves out. */
export const WWW_PREFIX = 'www.';
