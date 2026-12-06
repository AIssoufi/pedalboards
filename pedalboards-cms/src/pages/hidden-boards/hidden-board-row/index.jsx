// Components
import { LineIcon } from '../../../components';

// Constants
import { LINE_ICONS } from '../../../components/line-icon/constants';
import { OPEN_ICON_SIZE, OPEN_TEXT } from '../constants';

// Style
import './style.scss';

/**
 * Props of {@link HiddenBoardRow}.
 *
 * @typedef {Object} HiddenBoardRowProps
 * @property {import('../utils').HiddenBoardRow | null} [row=null] - The row, as `toHiddenBoardRows`
 *   builds it; nothing is drawn without one.
 */

/**
 * Row of a board that the owner hid: its name, its author and their email, the reason, the day it
 * was hidden, and "Open", which opens its page on the site in a new tab, where "Show it again" is.
 *
 * @param {HiddenBoardRowProps} props
 * @returns {import('react').ReactElement | null} The row.
 */
const HiddenBoardRow = ({ row = null }) => {
  if (!row) return null;

  const {
    name, authorName, authorEmail, reason, hiddenAt, hiddenDay, href, openLabel
  } = row;

  return (
    <tr className="hidden-board-row">
      <th scope="row">
        <span className="hidden-board-row-name">{name}</span>
      </th>
      <td>
        <span className="hidden-board-row-author">{authorName}</span>
        {authorEmail && <span className="hidden-board-row-detail">{authorEmail}</span>}
      </td>
      <td className="hidden-board-row-reason">{reason}</td>
      <td className="hidden-board-row-day">{hiddenAt && <time dateTime={hiddenAt}>{hiddenDay}</time>}</td>
      <td>
        <div className="hidden-board-row-actions">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="btn hidden-board-row-open"
            aria-label={openLabel}
          >
            <LineIcon path={LINE_ICONS.external} size={OPEN_ICON_SIZE} />
            {OPEN_TEXT}
          </a>
        </div>
      </td>
    </tr>
  );
};

export default HiddenBoardRow;
