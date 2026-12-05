// Dependencies
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

// Constants
import { FAILED_OUTCOMES } from '../constants';
import {
  DISMISS_ICON_PATH,
  DISMISS_ICON_SIZE,
  DISMISS_LABEL,
  TICK_ICON_PATH,
  TICK_ICON_SIZE,
  TOAST_CONTENTS,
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
 * @returns {import('react').ReactNode} The text, with the name in bold, and its link; nothing for
 *   an unknown outcome.
 */
const renderText = ({ outcome, boardName }) => {
  const content = TOAST_CONTENTS[outcome];
  if (!content) return null;

  return (
    <>
      {content.hasName && <strong>{toShownBoardName(boardName)}</strong>}
      {content.hasName ? ` ${content.text}` : content.text}
      {content.link && (
        <>
          {' '}
          <Link className="save-toast-link" to={content.link.to}>{content.link.text}</Link>
        </>
      )}
    </>
  );
};

/**
 * Toast at the foot of the builder that reports a save, in the browser or in the account, a
 * failed one, or a shared board that became the visitor's own. A save in the account links to My
 * pedalboards. Its status region stays in the page, so that screen readers read each notice, and
 * the toast hides after a few seconds or with its button. It renders inside a router.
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

  const isFailure = FAILED_OUTCOMES.includes(notice?.outcome);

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
