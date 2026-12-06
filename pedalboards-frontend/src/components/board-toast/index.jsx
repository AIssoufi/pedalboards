// Dependencies
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

// Constants
import {
  DISMISS_ICON_PATH,
  DISMISS_ICON_SIZE,
  DISMISS_LABEL,
  TICK_ICON_PATH,
  TICK_ICON_SIZE,
  TOAST_DURATION,
  TOAST_ICON_VIEW_BOX
} from './constants';

// Utils
import { toShownBoardName } from '../../redux/board/utils';

// Style
import './style.scss';

/**
 * Notice that the toast shows: the outcome of the main action, and a number that changes with each
 * action, so that saving twice shows the toast for its full time again.
 *
 * @typedef {Object} ToastNotice
 * @property {string} outcome - Outcome of the action, a key of the contents of the toast.
 * @property {number} count - Number of the action.
 */

/**
 * Content of the toast of an outcome: its text, which follows the name of the board in bold when
 * `hasName` is true, and the link that ends it, if any.
 *
 * @typedef {Object} ToastContent
 * @property {string} text - Text of the toast.
 * @property {boolean} hasName - Whether the name of the board starts it.
 * @property {{ to: string, text: string }} [link] - Link that ends it.
 */

// No contents, and no failure, by default
const NO_CONTENTS = Object.freeze({});
const NO_FAILED_OUTCOMES = Object.freeze([]);

/**
 * Props of {@link BoardToast}.
 *
 * @typedef {Object} BoardToastProps
 * @property {ToastNotice | null} [notice=null] - Notice to show, none to hide the toast.
 * @property {string} [boardName=''] - Name of the board, which the toast of a success starts with.
 * @property {Record<string, ToastContent>} [contents={}] - Content of the toast of each outcome of
 *   the page.
 * @property {string[]} [failedOutcomes=[]] - Outcomes that the toast shows as a failure, without a
 *   tick.
 * @property {() => void} [onDismiss] - Called by the dismiss button, and once the toast has stayed
 *   for TOAST_DURATION.
 */

/**
 * Builds the text of a notice.
 *
 * @param {Object} params
 * @param {string} params.outcome - Outcome of the action.
 * @param {string} params.boardName - Name of the board.
 * @param {Record<string, ToastContent>} params.contents - Content of each outcome.
 * @returns {import('react').ReactNode} The text, with the name in bold, and its link; nothing for
 *   an unknown outcome.
 */
const renderText = ({ outcome, boardName, contents }) => {
  const content = Object.hasOwn(contents, outcome) ? contents[outcome] : null;
  if (!content) return null;

  return (
    <>
      {content.hasName && <strong>{toShownBoardName(boardName)}</strong>}
      {content.hasName ? ` ${content.text}` : content.text}
      {content.link && (
        <>
          {' '}
          <Link className="board-toast-link" to={content.link.to}>{content.link.text}</Link>
        </>
      )}
    </>
  );
};

/**
 * Toast at the foot of a page that reports what became of a pedalboard: saved, copied, or a
 * failure, each with the text and the link that the page gives for its outcome. Its status region
 * stays in the page, so that screen readers read each notice, and the toast hides after a few
 * seconds or with its button. It renders inside a router.
 *
 * @param {BoardToastProps} props
 */
const BoardToast = ({
  notice = null, boardName = '', contents = NO_CONTENTS, failedOutcomes = NO_FAILED_OUTCOMES, onDismiss
}) => {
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

  const isFailure = Array.isArray(failedOutcomes) && failedOutcomes.includes(notice?.outcome);
  const toastContents = contents ?? NO_CONTENTS;

  return (
    <div className="board-toast-region" role="status">
      {notice && (
        <div className={isFailure ? 'board-toast board-toast-failed' : 'board-toast'}>
          {!isFailure && (
            <svg
              className="board-toast-tick"
              width={TICK_ICON_SIZE}
              height={TICK_ICON_SIZE}
              viewBox={TOAST_ICON_VIEW_BOX}
              aria-hidden="true"
              focusable="false"
            >
              <path d={TICK_ICON_PATH} />
            </svg>
          )}
          <span className="board-toast-text">{renderText({ outcome: notice.outcome, boardName, contents: toastContents })}</span>
          <button
            type="button"
            className="board-toast-dismiss"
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

export default BoardToast;
