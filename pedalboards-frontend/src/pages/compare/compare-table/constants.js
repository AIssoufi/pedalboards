/** Names the box of the table, which scrolls sideways on a phone. */
export const TABLE_REGION_LABEL = 'Plugin comparison';

/** Caption of the table for screen readers. */
export const TABLE_CAPTION = 'Plugins side by side';

/** Heading of the column of the row names, at the corner of the table. */
export const CORNER_HEADING = 'Plugin';

/** Shown in a cell whose value the plugin does not give. */
export const UNKNOWN_TEXT = 'Unknown';

/** Read after the number of controls of the plugin that has the most, which amber marks. */
export const MOST_CONTROLS_TEXT = '(most controls)';

/** Separates the categories of a plugin in its cell. */
export const CATEGORY_SEPARATOR = ', ';

/** Starts the version of a plugin, as on its page. */
export const VERSION_PREFIX = 'v';

/**
 * Rows of the table, in their order. `isCode` sets a value in the monospace font, as an
 * identifier rather than prose.
 *
 * @type {ReadonlyArray<{ key: string, label: string, isCode?: boolean }>}
 */
export const ROWS = Object.freeze([
  { key: 'brand', label: 'Brand' },
  { key: 'author', label: 'Author' },
  { key: 'category', label: 'Category' },
  { key: 'controls', label: 'Controls' },
  { key: 'version', label: 'Version', isCode: true },
  { key: 'identifier', label: 'Identifier', isCode: true }
]);

/** Fewest plugins for which a highlight of the most controls compares anything. */
export const MIN_HIGHLIGHT_COUNT = 2;

/** Custom property of the table that holds its number of plugins, which sets its least width. */
export const COLUMNS_PROPERTY = '--compare-columns';

/** Name of the last row, whose buttons put each plugin on the pedalboard. */
export const ACTION_ROW_LABEL = 'Action';
