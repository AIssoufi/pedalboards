// Dependencies
import { Link } from 'react-router';

// Constants
import { BOARD_PATHNAME } from '../../../constants/routes';
import {
  BUILD_TEXT, EMPTY_TEXT, EMPTY_TITLE, SLOT_ICON_PATH, SLOT_ICON_SIZE, SLOT_ICON_VIEW_BOX
} from './constants';

// Style
import './style.scss';

/**
 * State of My pedalboards while the account holds no pedalboard: an empty dashed slot, a word on
 * how a board lands here, and a link to the builder. It renders inside a router.
 */
const EmptyBoards = () => (
  <div className="empty-boards">
    <div className="empty-boards-slot" aria-hidden="true">
      <svg width={SLOT_ICON_SIZE} height={SLOT_ICON_SIZE} viewBox={SLOT_ICON_VIEW_BOX} focusable="false">
        <path d={SLOT_ICON_PATH} />
      </svg>
    </div>
    <h2 className="empty-boards-title">{EMPTY_TITLE}</h2>
    <p className="empty-boards-text">{EMPTY_TEXT}</p>
    <Link className="empty-boards-build" to={BOARD_PATHNAME}>{BUILD_TEXT}</Link>
  </div>
);

export default EmptyBoards;
