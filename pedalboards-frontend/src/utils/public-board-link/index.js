// Constants
import { PUBLIC_BOARD_PATHNAME } from '../../constants/routes';

// Utils
import { isNonBlankText } from '../text';

/**
 * Builds the path of the page of a public pedalboard, with its slug encoded so that a `/`, `?` or
 * `#` of a slug edited by hand stays in its path segment.
 *
 * @param {unknown} slug - Slug of the board, such as `k7mq2x9pa4re`.
 * @returns {string|null} The path, or null without a slug.
 * @example
 * buildPublicBoardPathname('k7mq2x9pa4re'); // '/b/k7mq2x9pa4re'
 * buildPublicBoardPathname(''); // null
 */
export const buildPublicBoardPathname = slug => (isNonBlankText(slug)
  ? `${PUBLIC_BOARD_PATHNAME}/${encodeURIComponent(slug.trim())}`
  : null);
