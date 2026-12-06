// Dependencies
import { Link } from 'react-router';

// Constants
import { TABS_LABEL } from './constants';
import { REVIEW_QUEUE_PATH } from '../../../utils/admin-paths/constants';

// Utils
import { toTabPath } from './utils';

// Style
import './style.scss';

/**
 * Props of QueueTabs.
 *
 * @typedef {Object} QueueTabsProps
 * @property {import('../utils').QueueTab[]} [tabs=[]] - The tabs, with their counts.
 * @property {string} [currentStatus] - Status of the tab shown.
 */

/**
 * Links to the tabs of the review queue, each with its count. The link of the tab shown carries
 * `aria-current`; each one keeps its own address, so a tab can be opened again from the history.
 *
 * @param {QueueTabsProps} props
 * @returns {import('react').ReactElement} The tabs.
 */
const QueueTabs = ({ tabs = [], currentStatus }) => (
  <nav className="queue-tabs" aria-label={TABS_LABEL}>
    {tabs.map(({ status, label, count }) => (
      <Link
        key={status}
        to={toTabPath({ basePath: REVIEW_QUEUE_PATH, status })}
        className="queue-tab"
        aria-current={status === currentStatus ? 'page' : undefined}
      >
        {label}
        <span className="queue-tab-count">{count}</span>
      </Link>
    ))}
  </nav>
);

export default QueueTabs;
