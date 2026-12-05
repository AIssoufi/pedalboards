// Components
import BoardButton from '../../board-button';
import HeartIcon from '../../heart-icon';

// Constants
import { BOARD_BUTTON_VARIANTS } from '../../board-button/constants';
import { COMPARE_TEXT, FAVOURITE_TEXT } from './constants';

// Style
import './style.scss';

/**
 * Props of {@link DetailsActions}.
 *
 * @typedef {Object} DetailsActionsProps
 * @property {boolean} [isOnBoard=false] - Whether the plugin is on the pedalboard: its button is
 *   then pressed and reads "On your board".
 * @property {() => void} [onBoardToggle] - Called when the board button is clicked. No button
 *   without it.
 * @property {boolean} [isFavourite=false] - Whether the plugin is a favourite: its button is then
 *   pressed and its heart filled.
 * @property {() => void} [onFavouriteToggle] - Called when the favourite button is clicked. No
 *   button without it.
 * @property {boolean} [isCompared=false] - Whether the plugin is in the compare selection: its
 *   button is then pressed.
 * @property {() => void} [onCompareToggle] - Called when the compare button is clicked. No button
 *   without it.
 */

/**
 * Actions of the plugin page: toggle buttons that put the plugin on the pedalboard, the main action
 * in amber, then keep it among the favourites and in the compare selection. The pressed states
 * tell where the plugin is; the names of the favourite and compare buttons stay the same, while
 * the board button reads "On your board" once pressed. Renders nothing without any handler.
 *
 * @param {DetailsActionsProps} props
 */
const DetailsActions = ({
  isOnBoard = false, onBoardToggle, isFavourite = false, onFavouriteToggle, isCompared = false,
  onCompareToggle
}) => {
  const hasBoardButton = typeof onBoardToggle === 'function';
  const hasFavouriteButton = typeof onFavouriteToggle === 'function';
  const hasCompareButton = typeof onCompareToggle === 'function';

  if (!hasBoardButton && !hasFavouriteButton && !hasCompareButton) return null;

  return (
    <div className="details-actions">
      {hasBoardButton && (
        <BoardButton variant={BOARD_BUTTON_VARIANTS.PRIMARY} isOnBoard={isOnBoard} onToggle={() => onBoardToggle()} />
      )}
      {hasFavouriteButton && (
        <button className="details-action" type="button" aria-pressed={isFavourite === true} onClick={() => onFavouriteToggle()}>
          <HeartIcon className="details-action-heart" />
          {FAVOURITE_TEXT}
        </button>
      )}
      {hasCompareButton && (
        <button className="details-action" type="button" aria-pressed={isCompared === true} onClick={() => onCompareToggle()}>
          {COMPARE_TEXT}
        </button>
      )}
    </div>
  );
};

export default DetailsActions;
