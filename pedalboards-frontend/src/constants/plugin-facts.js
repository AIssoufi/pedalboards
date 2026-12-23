/** Shown in place of a fact that the plugin does not give, on its page and in the comparison. */
export const UNKNOWN_TEXT = 'Unknown';

/**
 * Name of each system that a plugin can run on, under its id in the API and in the URL of the
 * catalogue, in the order of the pages.
 */
export const SYSTEM_NAMES = new Map([
  ['linux', 'Linux'],
  ['windows', 'Windows'],
  ['macos', 'macOS']
]);

/** Says what the systems of a plugin are. */
export const SYSTEMS_TERM = 'Runs on';

/** Text of each price that the API sends. */
export const PRICE_TEXTS = new Map([
  ['free', 'Free'],
  ['paid', 'Paid']
]);

/** Text of the link to the official page of a plugin. */
export const OFFICIAL_PAGE_TEXT = 'Official page';
