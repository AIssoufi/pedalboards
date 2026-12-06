// Constants
import {
  EYE_OFF_ICON_PATH, EYE_OFF_ICON_SIZE, EYE_OFF_ICON_VIEW_BOX, HIDE_TEXT
} from './constants';

// Hooks
import useFocusAfterChange from '../hooks/useFocusAfterChange';

// Style
import './style.scss';

/**
 * Props of {@link HideBoardButton}.
 *
 * @typedef {Object} HideBoardButtonProps
 * @property {number} [changeCount=0] - Count of the hidings and showings made on the page: the
 *   button takes the focus once "Show it again" brought it back.
 * @property {() => void} [onHide] - Called by the button, which opens the window of the reason.
 */

/**
 * Discreet red button with which the owner hides the public board of another member, in the place
 * of "Report this board" that everyone else sees (decision C3 of the accounts design). It opens
 * the window that asks for the reason.
 *
 * @param {HideBoardButtonProps} props
 */
const HideBoardButton = ({ changeCount = 0, onHide }) => {
  const buttonRef = useFocusAfterChange(changeCount);

  return (
    <button
      ref={buttonRef}
      type="button"
      className="hide-board-button"
      onClick={() => {
        if (typeof onHide === 'function') onHide();
      }}
    >
      <svg width={EYE_OFF_ICON_SIZE} height={EYE_OFF_ICON_SIZE} viewBox={EYE_OFF_ICON_VIEW_BOX} aria-hidden="true" focusable="false">
        <path d={EYE_OFF_ICON_PATH} />
      </svg>
      {HIDE_TEXT}
    </button>
  );
};

export default HideBoardButton;
