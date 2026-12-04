// Constants
import {
  CATEGORY_SEPARATOR, MIN_HIGHLIGHT_COUNT, ROWS, VERSION_PREFIX
} from './constants';

// Utils
import { toPluginCategories } from '../../../utils/plugin-categories';
import { isNonBlankText } from '../../../utils/text';

/**
 * Cell of the table: its text, or null when the plugin does not give the value.
 *
 * @typedef {Object} CompareCell
 * @property {string} id - Id of the plugin of the column.
 * @property {string | null} text - Text of the cell.
 * @property {boolean} [isMost] - Whether the cell holds the most controls of the table.
 */

/**
 * Row of the table: its name, then one cell per plugin.
 *
 * @typedef {Object} CompareRow
 * @property {string} key - Key of the row.
 * @property {string} label - Name of the row.
 * @property {boolean} [isCode] - Whether its values are identifiers, set in the monospace font.
 * @property {Array<CompareCell>} cells - Cells of the row, in the order of the plugins.
 */

/**
 * Counts the controls of a plugin: the entries of its control ports.
 *
 * @param {unknown} controlPorts - Control ports of the plugin, as the API gives them.
 * @returns {number} The number of entries that are objects, 0 when the value is not a list.
 */
export const countControls = (controlPorts) => {
  if (!Array.isArray(controlPorts)) return 0;

  return controlPorts.filter(port => typeof port === 'object' && port !== null).length;
};

/**
 * Finds the number of controls that the table highlights: the most of the plugins, when it
 * compares at least two of them that do not all have the same number.
 *
 * @param {Array<number>} counts - Number of controls of each plugin.
 * @returns {number | null} The most controls, or null when no cell is highlighted.
 * @example
 * findMostControls([6, 13, 5]); // 13
 * findMostControls([6, 6]); // null
 */
export const findMostControls = (counts) => {
  if (counts.length < MIN_HIGHLIGHT_COUNT) return null;

  const most = Math.max(...counts);
  const isTie = counts.every(count => count === most);
  return isTie ? null : most;
};

/**
 * Gives a text of the API without its spaces, or null when it is not a text other than spaces.
 *
 * @param {unknown} value - Value of the API.
 * @returns {string | null} The text, or null.
 */
const toCellText = value => (isNonBlankText(value) ? value.trim() : null);

/**
 * Builds the text of each row for a plugin, by the key of the row.
 *
 * @param {Object} plugin - Plugin of the API.
 * @returns {Record<string, string | null>} The texts, null for a value that the plugin lacks.
 */
const toRowTexts = (plugin) => {
  const categories = toPluginCategories(plugin.categories);
  const version = toCellText(plugin.version);

  return {
    brand: toCellText(plugin.brand),
    author: toCellText(plugin.author?.name),
    category: categories.length > 0 ? categories.join(CATEGORY_SEPARATOR) : null,
    controls: String(countControls(plugin.controlPorts)),
    version: version === null ? null : `${VERSION_PREFIX}${version}`,
    identifier: toCellText(plugin.uri)
  };
};

/**
 * Builds the rows of the table for some plugins: brand, author, categories, number of controls,
 * version and identifier, the most controls highlighted.
 *
 * @param {Array<Object>} plugins - Plugins of the columns, each with its `_id`.
 * @returns {Array<CompareRow>} The rows, in the order of ROWS.
 */
export const buildRows = (plugins) => {
  const columns = plugins.map(plugin => ({
    id: plugin._id,
    texts: toRowTexts(plugin),
    controlCount: countControls(plugin.controlPorts)
  }));
  // Null when nothing is highlighted, which no count equals
  const mostControls = findMostControls(columns.map(column => column.controlCount));

  return ROWS.map(row => ({
    ...row,
    cells: columns.map(({ id, texts, controlCount }) => {
      const isMost = row.key === 'controls' && controlCount === mostControls;
      return { id, text: texts[row.key], isMost };
    })
  }));
};

/**
 * Builds the class of a cell: the one of its row, then the monospace font of an identifier and the
 * amber of the most controls.
 *
 * @param {Object} params
 * @param {string} params.rowKey - Key of the row of the cell.
 * @param {boolean} [params.isCode=false] - Whether the row holds identifiers.
 * @param {boolean} [params.isMost=false] - Whether the cell holds the most controls.
 * @returns {string} Such as `compare-table-controls is-most`.
 */
export const buildCellClassName = ({ rowKey, isCode = false, isMost = false }) => [
  `compare-table-${rowKey}`,
  isCode && 'compare-table-code',
  isMost && 'is-most'
].filter(Boolean).join(' ');
