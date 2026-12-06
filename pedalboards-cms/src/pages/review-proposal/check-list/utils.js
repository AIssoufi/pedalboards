// Constants
import {
  CHECK_IDS, CHECK_TEXTS, KILOBYTE, MEGABYTE, PICTURE_TYPE_NAMES, UNKNOWN_PICTURE_TYPE
} from './constants';
import { CHECK_STATUSES, PROPOSAL_KINDS } from '../../../utils/review/constants';

/**
 * A line of the list of the checks.
 *
 * @typedef {Object} CheckLine
 * @property {string} id - Id of the check.
 * @property {string} status - One of CHECK_STATUSES.
 * @property {string} text - What it found.
 */

/**
 * Writes the size of a picture.
 *
 * @param {unknown} bytes - Size, in bytes.
 * @returns {string} The size, such as `612 KB` or `1.4 MB`.
 * @example
 * formatPictureSize(626688); // '612 KB'
 */
export const formatPictureSize = (bytes) => {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes >= MEGABYTE) return `${(bytes / MEGABYTE).toFixed(1)} MB`;

  return `${Math.max(1, Math.round(bytes / KILOBYTE))} KB`;
};

/**
 * Picks the sentences of a check: the id check reads differently for a new plugin and an update.
 *
 * @param {Object} params
 * @param {string} params.id - Id of the check.
 * @param {string} params.kind - Kind of the proposal.
 * @returns {Object | null} The sentences by status, or nothing for a check the admin does not know.
 */
const pickTexts = ({ id, kind }) => {
  if (id === CHECK_IDS.id) return kind === PROPOSAL_KINDS.update ? CHECK_TEXTS.idOfUpdate : CHECK_TEXTS.idOfNewPlugin;

  return Object.hasOwn(CHECK_TEXTS, id) ? CHECK_TEXTS[id] : null;
};

/**
 * Gives the lines of the automatic checks of a proposal, each with what it found.
 *
 * @param {Object} params
 * @param {unknown} params.checks - Checks, as the API gives them.
 * @param {string} [params.kind] - Kind of the proposal.
 * @returns {CheckLine[]} The lines, in the order of the API, without the checks the admin does not
 *   know.
 */
export const toCheckLines = ({ checks, kind }) => {
  if (!Array.isArray(checks)) return [];

  return checks.flatMap((check) => {
    const texts = pickTexts({ id: check?.id, kind });
    const status = Object.values(CHECK_STATUSES).includes(check?.status) ? check.status : null;
    const write = texts && status ? texts[status] : null;
    if (typeof write !== 'function') return [];

    const type = Object.hasOwn(PICTURE_TYPE_NAMES, check.type) ? PICTURE_TYPE_NAMES[check.type] : UNKNOWN_PICTURE_TYPE;
    const text = write({ pluginId: check.pluginId ?? '', type, size: formatPictureSize(check.size) });

    return [{ id: check.id, status, text: text.trim() }];
  });
};
