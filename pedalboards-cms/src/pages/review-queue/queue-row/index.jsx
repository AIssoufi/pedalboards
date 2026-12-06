// Dependencies
import { Link } from 'react-router';
import GhostPedal from 'pedalboards-frontend/src/components/ghost-pedal';

// Components
import { LineIcon, StatusPill } from '../../../components';

// Constants
import { LINE_ICONS } from '../../../components/line-icon/constants';
import { CHECK_ICON_SIZE, ROW_KNOB_COUNT } from './constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

// Style
import './style.scss';

/**
 * Props of QueueRow.
 *
 * @typedef {Object} QueueRowProps
 * @property {import('../utils').QueueRow | null} [row] - The proposal.
 */

/**
 * Row of the review queue: the picture of the proposal, its title and kind, who sent it and when,
 * then the summary of its checks, its status and the link to its review.
 *
 * @param {QueueRowProps} props
 * @returns {import('react').ReactElement | null} The row, or nothing without one.
 */
const QueueRow = ({ row = null }) => {
  if (!row) return null;

  const {
    title, kindLabel, meta, pictureUrl, checks, statusLabel, statusTone, link
  } = row;

  return (
    <li className="queue-row">
      <div className="queue-row-picture">
        {isNonBlankText(pictureUrl) ? (
          <img src={pictureUrl} alt="" />
        ) : (
          <GhostPedal className="queue-row-pedal" knobCount={ROW_KNOB_COUNT} />
        )}
      </div>
      <div className="queue-row-body">
        <div className="queue-row-head">
          <h2>{title}</h2>
          <span className="queue-row-kind">{kindLabel}</span>
        </div>
        <p className="queue-row-meta">{meta}</p>
      </div>
      <div className="queue-row-side">
        {checks && (
          <span className="queue-row-checks" data-fine={checks.isFine}>
            <LineIcon path={checks.isFine ? LINE_ICONS.check : LINE_ICONS.warning} size={CHECK_ICON_SIZE} />
            {checks.text}
          </span>
        )}
        <StatusPill label={statusLabel} tone={statusTone} />
        {link && (
          <Link to={link.to} className="queue-row-link" aria-label={`${link.text} ${title}`}>
            {link.text}
          </Link>
        )}
      </div>
    </li>
  );
};

export default QueueRow;
