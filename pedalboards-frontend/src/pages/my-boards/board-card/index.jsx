// Dependencies
import { useId } from 'react';
import { Link } from 'react-router';

// Components
import BoardPreview from './board-preview';

// Constants
import { GLOBE_ICON_PATH } from '../../../constants/icons';
import {
  DELETE_ICON_PATH,
  DELETE_ICON_SIZE,
  DELETE_LABEL_START,
  GLOBE_ICON_SIZE,
  ICON_VIEW_BOX,
  OPEN_TEXT,
  PRIVATE_HINT,
  PRIVATE_TEXT,
  PUBLIC_HINT,
  PUBLIC_PAGE_TEXT,
  PUBLIC_TEXT
} from './constants';

// Utils
import { toShownBoardName } from '../../../redux/board/utils';
import { buildBoardMeta } from '../../../utils/board-meta';
import { buildPublicBoardPathname } from '../../../utils/public-board-link';

// Style
import './style.scss';

/**
 * Props of {@link BoardCard}.
 *
 * @typedef {Object} BoardCardProps
 * @property {import('../../../services/member.service').AccountBoard} [board] - The pedalboard.
 * @property {Record<string, Object>} [pluginsById={}] - Plugins loaded, by id, which its drawing
 *   shows.
 * @property {Date} [now] - Time of the visit, from which it tells when the board changed; now by
 *   default.
 * @property {boolean} [isBusy=false] - Whether its visibility changes: the pill does nothing until
 *   it ends.
 * @property {(board: Object) => void} [onOpen] - Called with the board by the open button.
 * @property {(board: Object) => void} [onToggleVisibility] - Called with the board by the pill.
 * @property {(board: Object) => void} [onDelete] - Called with the board by the delete button.
 */

/**
 * Calls a handler of the props, when the parent gave one.
 *
 * @param {unknown} handler - Handler to call.
 * @param {unknown} value - Value to call it with.
 */
const call = (handler, value) => {
  if (typeof handler === 'function') handler(value);
};

/**
 * Card of a pedalboard of the account, in a list: the drawing of its chain, its name, the count of
 * its pedals and when it changed, the pill that makes it public or private, and the buttons that
 * open it in the builder or delete it. A public board also links to its page. The buttons and the
 * link are described by its name, so that each one tells which board it acts on. Renders inside a
 * router.
 *
 * @param {BoardCardProps} props
 */
const BoardCard = ({
  board,
  pluginsById = {},
  now,
  isBusy = false,
  onOpen,
  onToggleVisibility,
  onDelete
}) => {
  const titleId = useId();
  const hintId = useId();
  const name = toShownBoardName(board?.name);
  const isPublic = board?.isPublic === true;
  const hint = isPublic ? PUBLIC_HINT : PRIVATE_HINT;
  const publicPathname = isPublic ? buildPublicBoardPathname(board?.slug) : null;

  return (
    <li className="board-card">
      <BoardPreview pedals={board?.pedals} pluginsById={pluginsById} />
      <div className="board-card-body">
        <div className="board-card-top">
          <div className="board-card-titles">
            <h2 id={titleId} className="board-card-name">{name}</h2>
            <p className="board-card-meta">{buildBoardMeta({ board: board ?? {}, now: now ?? new Date() })}</p>
          </div>
          <button
            type="button"
            className={isPublic ? 'board-card-visibility board-card-public' : 'board-card-visibility'}
            title={hint}
            aria-describedby={`${titleId} ${hintId}`}
            aria-disabled={isBusy || undefined}
            onClick={() => {
              if (!isBusy) call(onToggleVisibility, board);
            }}
          >
            <span className="board-card-dot" aria-hidden="true" />
            {isPublic ? PUBLIC_TEXT : PRIVATE_TEXT}
          </button>
          <span id={hintId} className="visually-hidden">{hint}</span>
        </div>
        <div className="board-card-actions">
          <button type="button" className="board-card-open" aria-describedby={titleId} onClick={() => call(onOpen, board)}>
            {OPEN_TEXT}
          </button>
          {publicPathname && (
            <Link className="board-card-public-page" to={publicPathname} aria-describedby={titleId}>
              <svg width={GLOBE_ICON_SIZE} height={GLOBE_ICON_SIZE} viewBox={ICON_VIEW_BOX} aria-hidden="true" focusable="false">
                <path d={GLOBE_ICON_PATH} />
              </svg>
              {PUBLIC_PAGE_TEXT}
            </Link>
          )}
          <button
            type="button"
            className="board-card-delete"
            aria-label={`${DELETE_LABEL_START} ${name}`}
            onClick={() => call(onDelete, board)}
          >
            <svg width={DELETE_ICON_SIZE} height={DELETE_ICON_SIZE} viewBox={ICON_VIEW_BOX} aria-hidden="true" focusable="false">
              <path d={DELETE_ICON_PATH} />
            </svg>
          </button>
        </div>
      </div>
    </li>
  );
};

export default BoardCard;
