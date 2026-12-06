// Dependencies
import { useEffect, useRef } from 'react';

// Constants
import { OWNER_CONTROLS_TEXTS } from './constants';

// Utils
import { isNonBlankText } from '../../../utils/text';

// Style
import './style.scss';

/**
 * Props of {@link OwnerControls}.
 *
 * @typedef {Object} OwnerControlsProps
 * @property {boolean} [isHidden=false] - Whether the owner hid the board.
 * @property {string} [reason=''] - Why they hid it.
 * @property {boolean} [isShowing=false] - Whether the board is being shown again.
 * @property {string} [error=''] - Why it was not shown again, read out at once.
 * @property {string} [message=''] - What the last change did, read out by the status region.
 * @property {number} [changeCount=0] - Count of the changes made: the button takes the focus each
 *   time it moves, as the button that had it is gone.
 * @property {() => void} [onHide] - Called by "Hide this board".
 * @property {() => void} [onShow] - Called by "Show it again".
 */

/**
 * Controls that the owner sees on a public board of another member (decision P8 of the accounts
 * design): "Hide this board", or, once hidden, the banner "Hidden from the public" with the
 * reason and "Show it again".
 *
 * @param {OwnerControlsProps} props
 */
const OwnerControls = ({
  isHidden = false,
  reason = '',
  isShowing = false,
  error = '',
  message = '',
  changeCount = 0,
  onHide,
  onShow
}) => {
  const buttonRef = useRef(null);
  const shownCountRef = useRef(changeCount);

  useEffect(() => {
    if (changeCount === shownCountRef.current) return;
    shownCountRef.current = changeCount;
    buttonRef.current?.focus();
  }, [changeCount]);

  const onClick = isHidden ? onShow : onHide;
  const buttonText = isShowing ? OWNER_CONTROLS_TEXTS.SHOWING : OWNER_CONTROLS_TEXTS.SHOW;

  return (
    <section
      className={isHidden ? 'owner-controls owner-controls-hidden' : 'owner-controls'}
      aria-label={OWNER_CONTROLS_TEXTS.REGION_LABEL}
    >
      {isHidden ? (
        <p className="owner-controls-text">
          <strong className="owner-controls-label">{OWNER_CONTROLS_TEXTS.HIDDEN_LABEL}</strong>
          {' '}
          {typeof reason === 'string' ? reason : ''}
        </p>
      ) : (
        <p className="owner-controls-text">{OWNER_CONTROLS_TEXTS.SHOWN_TEXT}</p>
      )}
      <button
        ref={buttonRef}
        type="button"
        className={isHidden ? 'owner-controls-show' : 'owner-controls-hide'}
        aria-disabled={isShowing || undefined}
        onClick={() => {
          if (!isShowing && typeof onClick === 'function') onClick();
        }}
      >
        {isHidden ? buttonText : OWNER_CONTROLS_TEXTS.HIDE}
      </button>
      <p className="owner-controls-error" role="alert">{isNonBlankText(error) ? error : ''}</p>
      <p className="visually-hidden" role="status">{isNonBlankText(message) ? message : ''}</p>
    </section>
  );
};

export default OwnerControls;
