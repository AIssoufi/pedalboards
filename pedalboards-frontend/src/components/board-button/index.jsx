// Constants
import { BOARD_BUTTON_VARIANTS } from './constants';

// Utils
import { buildBoardButtonName, pickBoardButtonText } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link BoardButton}.
 *
 * @typedef {Object} BoardButtonProps
 * @property {string} [title=''] - Title of the plugin, which ends the name of a button among
 *   others. Without one, the text names the button.
 * @property {boolean} [isOnBoard=false] - Whether the plugin is on the board: the button is then
 *   pressed and reads "On your board".
 * @property {() => void} [onToggle] - Called to add the plugin to the board, or take it out.
 * @property {string} [variant=BOARD_BUTTON_VARIANTS.COMPACT] - One of BOARD_BUTTON_VARIANTS.
 * @property {string} [className] - Class added to the button, to place it.
 */

/**
 * Toggle button that adds a plugin to the pedalboard of the visitor, or takes it out, on the
 * cards of the catalogue, the page of a plugin and the compare table. The header counts the
 * pedals of the board.
 *
 * @param {BoardButtonProps} props
 */
const BoardButton = ({
  title = '',
  isOnBoard = false,
  onToggle,
  variant = BOARD_BUTTON_VARIANTS.COMPACT,
  className
}) => {
  const isPressed = isOnBoard === true;
  const text = pickBoardButtonText({ isOnBoard: isPressed, variant });
  const isSecondary = variant === BOARD_BUTTON_VARIANTS.SECONDARY;
  const buttonClassName = [
    'board-button',
    isSecondary ? 'board-button-secondary' : 'board-button-compact',
    className
  ].filter(Boolean).join(' ');

  return (
    <button
      type="button"
      className={buttonClassName}
      aria-label={buildBoardButtonName({ text, title })}
      aria-pressed={isPressed}
      onClick={() => {
        if (typeof onToggle === 'function') onToggle();
      }}
    >
      {text}
    </button>
  );
};

export default BoardButton;
