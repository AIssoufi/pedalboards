/** Name of each plugin format that the API sends, in the order of the pages. */
export const FORMAT_NAMES = new Map([
  ['lv2', 'LV2'],
  ['vst2', 'VST2'],
  ['vst3', 'VST3'],
  ['au', 'AU'],
  ['ladspa', 'LADSPA'],
  ['standalone', 'Standalone']
]);

/** Separates the formats of a system. */
export const FORMAT_SEPARATOR = ', ';
