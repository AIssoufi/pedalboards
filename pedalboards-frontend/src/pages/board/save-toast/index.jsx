// Dependencies
import { useEffect, useRef } from 'react';

// Constants
import { SAVE_OUTCOMES } from '../constants';
import {
  COPIED_TEXT,
  DISMISS_ICON_PATH,
  DISMISS_ICON_SIZE,
  DISMISS_LABEL,
  SAVE_FAILED_TEXT,
  SAVED_TEXT,
  TICK_ICON_PATH,
  TICK_ICON_SIZE,
  TOAST_DURATION,
  TOAST_ICON_VIEW_BOX
} from './constants';

// Utils
import { toShownBoardName } from '../../../redux/board/utils';

// Style
import './style.scss';

/**
 * Notice that the toast shows: the outcome of the main action, and a number that changes with each
 * action, so that saving twice shows the toast for its full time again.
 *
 * @typedef {Object} ToastNotice
 * @property {string} outcome - One of SAVE_OUTCOMES.
 * @property {number} count - Number of the action.
 */

/**
 * Props of {@link SaveToast}.
 *
 * @typedef {Object} SaveToastProps
 * @property {ToastNotice | null} [notice=null] - Notice to show, none to hide the toast.
 * @property {string} [boardName=''] - Name of the board, which the toast of a success starts with.
 * @property {() => void} [onDismiss] - Called by the dismiss button, and once the toast has stayed
 *   for TOAST_DURATION.
 */

/**
 * Builds the text of a notice.
 *
 * @param {Object} params
 * @param {string} params.outcome - One of SAVE_OUTCOMES.
 * @param {string} params.boardName - Name of the board.
 * @returns {import('react').ReactNode} The text, with the name in bold.
 */
const renderText = ({ outcome, boardName }) => {
  if (outcome === SAVE_OUTCOMES.FAILED) return SAVE_FAILED_TEXT;

  const ending = outcome === SAVE_OUTCOMES.COPIED ? COPIED_TEXT : SAVED_TEXT;
  return (
    <>
      <strong>{toShownBoardName(boardName)}</strong>
      {` ${ending}`}
    </>
  );
};

/**
 * Toast at the foot of the builder that reports a save, a failed one, or a shared board that became
 * the visitor's own. Its status region stays in the page, so that screen readers read each notice,
 * and the toast hides after a few seconds or with its button.
 *
 * @param {SaveToastProps} props
 */
const SaveToast = ({ notice = null, boardName = '', onDismiss }) => {
  const onDismissRef = useRef(onDismiss);
  const count = notice?.count ?? null;

  useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  useEffect(() => {
    if (count === null) return undefined;

    const timer = setTimeout(() => {
      if (typeof onDismissRef.current === 'function') onDismissRef.current();
    }, TOAST_DURATION);
    return () => clearTimeout(timer);
  }, [count]);

  const isFailure = notice?.outcome === SAVE_OUTCOMES.FAILED;

  return (
    <div className="save-toast-region" role="status">
      {notice && (
        <div className={isFailure ? 'save-toast save-toast-failed' : 'save-toast'}>
          {!isFailure && (
            <svg
              className="save-toast-tick"
              width={TICK_ICON_SIZE}
              height={TICK_ICON_SIZE}
              viewBox={TOAST_ICON_VIEW_BOX}
              aria-hidden="true"
              focusable="false"
            >
              <path d={TICK_ICON_PATH} />
            </svg>
          )}
          <span className="save-toast-text">{renderText({ outcome: notice.outcome, boardName })}</span>
          <button
            type="button"
            className="save-toast-dismiss"
            aria-label={DISMISS_LABEL}
            onClick={() => {
              if (typeof onDismiss === 'function') onDismiss();
            }}
          >
            <svg width={DISMISS_ICON_SIZE} height={DISMISS_ICON_SIZE} viewBox={TOAST_ICON_VIEW_BOX} aria-hidden="true" focusable="false">
              <path d={DISMISS_ICON_PATH} />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};

export default SaveToast;
