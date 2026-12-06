// Constants
import {
  DEFAULT_REPORT_TEXT, FLAG_ICON_PATH, FLAG_ICON_SIZE, FLAG_ICON_VIEW_BOX
} from './constants';

// Utils
import { isNonBlankText } from '../../utils/text';
import { buildReportHref } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link ReportLink}.
 *
 * @typedef {Object} ReportLinkProps
 * @property {string} [text='Report'] - Text of the link, such as "Report this board".
 * @property {string} [name=''] - Name of what is reported, as its page shows it.
 * @property {string} [pathname=''] - Path of its page, such as `/b/k7mq2x9pa4re`.
 */

/**
 * Link that reports a public board or a plugin to the owner by email, shown to every visitor
 * (decisions P1 and P10 of the accounts design, after article 16 of the EU Digital Services Act).
 * No queue keeps the reports: the owner answers each one.
 *
 * @param {ReportLinkProps} props
 */
const ReportLink = ({ text = DEFAULT_REPORT_TEXT, name = '', pathname = '' }) => (
  <a className="report-link" href={buildReportHref({ name, pathname })}>
    <svg width={FLAG_ICON_SIZE} height={FLAG_ICON_SIZE} viewBox={FLAG_ICON_VIEW_BOX} aria-hidden="true" focusable="false">
      <path d={FLAG_ICON_PATH} />
    </svg>
    {isNonBlankText(text) ? text.trim() : DEFAULT_REPORT_TEXT}
  </a>
);

export default ReportLink;
