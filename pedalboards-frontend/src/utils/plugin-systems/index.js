// Constants
import { SYSTEM_NAMES } from '../../constants/plugin-facts';
import { FORMAT_NAMES, FORMAT_SEPARATOR } from './constants';

/**
 * System that a plugin runs on, as the pages show it.
 *
 * @typedef {Object} SystemRow
 * @property {string} name - Name of the system, such as `macOS`.
 * @property {string} formats - Formats offered on it, such as `VST3, AU`, or an empty text when
 *   none is known.
 */

/**
 * Names the formats offered on a system, in the order of the pages.
 *
 * @param {unknown} formats - Formats that the API sends for the system.
 * @returns {string} Their names, without the formats that the pages do not know.
 */
const toFormatsText = (formats) => {
  if (!Array.isArray(formats)) return '';

  return [...FORMAT_NAMES]
    .filter(([format]) => formats.includes(format))
    .map(([, name]) => name)
    .join(FORMAT_SEPARATOR);
};

/**
 * Lists the systems that a plugin runs on, in the order of the pages, without the ones that the
 * pages do not know.
 *
 * @param {unknown} systems - Formats of each system, as the API sends them.
 * @returns {Array<SystemRow>} The systems, none when they are missing or not readable.
 * @example
 * toSystemRows({ macos: ['au', 'vst3'], linux: [] });
 * // [{ name: 'Linux', formats: '' }, { name: 'macOS', formats: 'VST3, AU' }]
 */
const toSystemRows = (systems) => {
  if (typeof systems !== 'object' || systems === null) return [];

  return [...SYSTEM_NAMES]
    .filter(([system]) => Object.hasOwn(systems, system))
    .map(([system, name]) => ({ name, formats: toFormatsText(systems[system]) }));
};

export { toSystemRows };
