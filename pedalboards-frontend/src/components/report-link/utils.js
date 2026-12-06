// Constants
import {
  EMAIL_LINE_BREAK, REPORT_ADDRESS, REPORT_QUESTION, REPORT_SUBJECT_START
} from './constants';

// Utils
import { buildCanonicalUrl } from '../../utils/canonical-url';

/**
 * Builds the `mailto:` link that reports a page to the owner, a public board or a plugin: the
 * subject names what is reported, and the body gives the address of its page, then asks why it
 * should go (decisions P1 and P10 of the accounts design). Each part is encoded, so that a name
 * with `&`, `?` or `#` keeps the whole subject.
 *
 * @param {Object} params
 * @param {unknown} params.name - Name of what is reported, as its page shows it.
 * @param {unknown} params.pathname - Path of its page, such as `/b/k7mq2x9pa4re`.
 * @returns {string} The link.
 * @example
 * buildReportHref({ name: 'Funky wah rig', pathname: '/b/k7mq2x9pa4re' });
 * // 'mailto:contact@issoufi.fr?subject=Report%3A%20Funky%20wah%20rig&body=https%3A%2F%2F…'
 */
export const buildReportHref = ({ name, pathname }) => {
  const shownName = typeof name === 'string' ? name.trim() : '';
  const pageUrl = buildCanonicalUrl(typeof pathname === 'string' ? pathname : '');
  const subject = `${REPORT_SUBJECT_START}${shownName}`.trim();
  const body = `${pageUrl}${EMAIL_LINE_BREAK}${REPORT_QUESTION}`;

  return `mailto:${REPORT_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
