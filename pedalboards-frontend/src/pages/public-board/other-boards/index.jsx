// Dependencies
import { useId } from 'react';
import { Link } from 'react-router';

// Utils
import { toShownBoardName } from '../../../redux/board/utils';
import { countWords } from '../../../utils/board-meta';
import { buildPublicBoardPathname } from '../../../utils/public-board-link';
import { buildOtherBoardsTitle } from './utils';

// Style
import './style.scss';

// No board by default
const NO_BOARDS = Object.freeze([]);

/**
 * Props of {@link OtherBoards}.
 *
 * @typedef {Object} OtherBoardsProps
 * @property {string} [authorName=''] - Display name of the author, whose first name the title
 *   gives.
 * @property {Array<{ slug: string, name?: string, pedalCount?: number }>} [boards=[]] - The other
 *   public boards of the author.
 */

/**
 * Side panel of a public pedalboard that links to the other public boards of its author, each
 * with its count of pedals. Renders nothing without one, and inside a router.
 *
 * @param {OtherBoardsProps} props
 */
const OtherBoards = ({ authorName = '', boards = NO_BOARDS }) => {
  const titleId = useId();
  const links = (Array.isArray(boards) ? boards : NO_BOARDS)
    .map(board => ({ ...board, pathname: buildPublicBoardPathname(board?.slug) }))
    .filter(({ pathname }) => pathname !== null);
  if (links.length === 0) return null;

  return (
    <aside className="other-boards" aria-labelledby={titleId}>
      <h2 id={titleId} className="other-boards-title">{buildOtherBoardsTitle(authorName)}</h2>
      <ul className="other-boards-list">
        {links.map(board => (
          <li key={board.slug} className="other-boards-item">
            <Link className="other-boards-link" to={board.pathname}>{toShownBoardName(board.name)}</Link>
            <span className="other-boards-count">
              {countWords({ count: Number.isInteger(board.pedalCount) ? board.pedalCount : 0, word: 'pedal' })}
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
};

export default OtherBoards;
