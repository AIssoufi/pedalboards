// Helpers
import { RequestHelper } from '../helpers';

// Constants
import { HIDDEN_BOARDS_PATH } from './constants';

/**
 * Builds the address of a public pedalboard among those that the owner hides.
 *
 * @param {string} slug - Slug of its page, encoded in the path.
 * @returns {string} The address, such as `/api/admin/boards/k7mq2x9pa4re`.
 */
const toBoardUrl = slug => `${HIDDEN_BOARDS_PATH}/${encodeURIComponent(slug)}`;

/**
 * Reads a public pedalboard as the owner sees it: hidden or not, with the reason and whether it is
 * one of their own (decision P8 of the accounts design).
 *
 * @param {string} slug - Slug of its page.
 * @returns {Promise<*>} The answer of the API, `{ data }` with the fields of a public board and
 *   `isHidden`, `hiddenReason` and `isOwnBoard`, or a rejection with a RequestError: a 404 for a
 *   private, deleted or unknown board, a 401 or a 403 for anyone but the owner.
 */
const getBoard = slug => RequestHelper.get(toBoardUrl(slug));

/**
 * Hides a public pedalboard from everyone else, with the reason that its author reads, or shows it
 * again. Its author gets an email either way.
 *
 * @param {Object} params
 * @param {string} params.slug - Slug of its page.
 * @param {boolean} params.isHidden - Whether to hide it, or show it again.
 * @param {string} [params.reason] - Why, required to hide it.
 * @returns {Promise<*>} The answer of the API, `{ data }` with the board as the owner sees it once
 *   changed, or a rejection with a RequestError.
 */
const setHidden = ({ slug, isHidden, reason }) => RequestHelper.send({
  url: toBoardUrl(slug),
  method: 'PATCH',
  body: isHidden ? { isHidden: true, reason } : { isHidden: false }
});

export { getBoard, setHidden };
