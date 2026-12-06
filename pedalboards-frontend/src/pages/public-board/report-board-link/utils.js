// Constants
import {
  EMAIL_LINE_BREAK, REPORT_ADDRESS, REPORT_QUESTION, REPORT_SUBJECT_START
} from './constants';

// Utils
import { buildCanonicalUrl } from '../../../utils/canonical-url';
import { buildPublicBoardPathname } from '../../../utils/public-board-link';

/**
 * Builds the `mailto:` link that reports a public board to the owner: the subject names the board,
 * and the body gives its address, then asks why it should go (decision P1 of the accounts design).
 * Each part is encoded, so that a name with `&`, `?` or `#` keeps the whole subject.
 *
 * @param {Object} params
 * @param {string} params.boardName - Name of the board, as its page shows it.
 * @param {string} params.slug - Slug of its page.
 * @returns {string} The link.
 * @example
 * buildReportHref({ boardName: 'Funky wah rig', slug: 'k7mq2x9pa4re' });
 * // 'mailto:contact@issoufi.fr?subject=Report%3A%20Funky%20wah%20rig&body=https%3A%2F%2F…'
 */
export const buildReportHref = ({ boardName, slug }) => {
  const name = typeof boardName === 'string' ? boardName.trim() : '';
  const boardUrl = buildCanonicalUrl(buildPublicBoardPathname(slug) ?? '');
  const subject = `${REPORT_SUBJECT_START}${name}`.trim();
  const body = `${boardUrl}${EMAIL_LINE_BREAK}${REPORT_QUESTION}`;

  return `mailto:${REPORT_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
