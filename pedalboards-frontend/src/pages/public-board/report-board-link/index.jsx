// Constants
import {
  FLAG_ICON_PATH, FLAG_ICON_SIZE, FLAG_ICON_VIEW_BOX, REPORT_TEXT
} from './constants';

// Utils
import { buildReportHref } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link ReportBoardLink}.
 *
 * @typedef {Object} ReportBoardLinkProps
 * @property {string} [boardName=''] - Name of the board, as its page shows it.
 * @property {string} [slug=''] - Slug of its page.
 */

/**
 * Link that reports a public board to the owner by email, shown to every visitor (decision P1 of
 * the accounts design, after article 16 of the EU Digital Services Act). No queue keeps the
 * reports: the owner answers each one.
 *
 * @param {ReportBoardLinkProps} props
 */
const ReportBoardLink = ({ boardName = '', slug = '' }) => (
  <a className="report-board-link" href={buildReportHref({ boardName, slug })}>
    <svg width={FLAG_ICON_SIZE} height={FLAG_ICON_SIZE} viewBox={FLAG_ICON_VIEW_BOX} aria-hidden="true" focusable="false">
      <path d={FLAG_ICON_PATH} />
    </svg>
    {REPORT_TEXT}
  </a>
);

export default ReportBoardLink;
