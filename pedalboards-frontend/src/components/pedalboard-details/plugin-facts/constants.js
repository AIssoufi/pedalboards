/** Term of the systems that the plugin runs on. */
export const SYSTEMS_TERM = 'Runs on';

/** Term of the price of the plugin. */
export const PRICE_TERM = 'Price';

/** Term of the licence of the plugin. */
export const LICENCE_TERM = 'Licence';

/** Name of each system that the API sends, in the order of the page. */
export const SYSTEM_NAMES = new Map([
  ['linux', 'Linux'],
  ['windows', 'Windows'],
  ['macos', 'macOS']
]);

/** Name of each plugin format that the API sends, in the order of the page. */
export const FORMAT_NAMES = new Map([
  ['lv2', 'LV2'],
  ['vst2', 'VST2'],
  ['vst3', 'VST3'],
  ['au', 'AU'],
  ['ladspa', 'LADSPA'],
  ['standalone', 'Standalone']
]);

/** Text of each price that the API sends. */
export const PRICE_TEXTS = new Map([
  ['free', 'Free'],
  ['paid', 'Paid']
]);

/** Separates the formats of a system. */
export const FORMAT_SEPARATOR = ', ';

/** Read by screen readers between a system and its formats, which the page sets apart. */
export const SYSTEM_SEPARATOR = ': ';
