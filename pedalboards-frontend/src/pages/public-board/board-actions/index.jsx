// Dependencies
import { Link } from 'react-router';

// Constants
import { GLOBE_ICON_PATH } from '../../../constants/icons';
import { ACCOUNT_STATUS } from '../../../redux/account/constants';
import {
  COPY_ICON_PATH,
  COPY_LINK_TEXT,
  ICON_SIZE,
  ICON_VIEW_BOX,
  LINK_COPIED_TEXT,
  SIGN_IN_TO_COPY_TEXT
} from './constants';

// Utils
import { getCopyBoardText } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link BoardActions}.
 *
 * @typedef {Object} BoardActionsProps
 * @property {string} [accountStatus] - One of ACCOUNT_STATUS: a signed-in member copies the board,
 *   a signed-out visitor is asked to sign in, and nothing shows while the session is read.
 * @property {string} [signInHref] - Address of the sign-in page, which comes back to the board.
 * @property {boolean} [isLinkCopied=false] - Whether the link of the page was copied.
 * @property {boolean} [isCopying=false] - Whether a copy to the account runs.
 * @property {boolean} [isCopied=false] - Whether the board was copied to the account.
 * @property {() => void} [onCopyLink] - Called to copy the link of the page.
 * @property {() => void} [onCopyBoard] - Called to copy the board to the account.
 */

/**
 * Draws a line icon of the buttons.
 *
 * @param {string} iconPath - Path of the icon.
 * @returns {import('react').ReactElement} The icon, hidden from screen readers.
 */
const renderIcon = iconPath => (
  <svg width={ICON_SIZE} height={ICON_SIZE} viewBox={ICON_VIEW_BOX} aria-hidden="true" focusable="false">
    <path d={iconPath} />
  </svg>
);

/**
 * Calls a handler of the props, when the parent gave one.
 *
 * @param {unknown} handler - Handler to call.
 */
const call = (handler) => {
  if (typeof handler === 'function') handler();
};

/**
 * Actions of a public pedalboard: copy the link of its page, then copy it to the account of a
 * signed-in member, which reads "Copying…" then "Copied", or a link to the sign-in page for a
 * signed-out visitor. A copy that runs or is done keeps its button focusable, marked disabled.
 * Renders inside a router.
 *
 * @param {BoardActionsProps} props
 */
const BoardActions = ({
  accountStatus = ACCOUNT_STATUS.UNKNOWN,
  signInHref = '',
  isLinkCopied = false,
  isCopying = false,
  isCopied = false,
  onCopyLink,
  onCopyBoard
}) => {
  const isCopyDisabled = isCopying || isCopied;

  return (
    <div className="board-actions">
      <button type="button" className="board-actions-link" onClick={() => call(onCopyLink)}>
        {renderIcon(GLOBE_ICON_PATH)}
        {isLinkCopied ? LINK_COPIED_TEXT : COPY_LINK_TEXT}
      </button>
      {accountStatus === ACCOUNT_STATUS.SIGNED_IN && (
        <button
          type="button"
          className="board-actions-copy"
          aria-disabled={isCopyDisabled || undefined}
          onClick={() => {
            if (!isCopyDisabled) call(onCopyBoard);
          }}
        >
          {renderIcon(COPY_ICON_PATH)}
          {getCopyBoardText({ isCopying, isCopied })}
        </button>
      )}
      {accountStatus === ACCOUNT_STATUS.SIGNED_OUT && signInHref && (
        <Link className="board-actions-copy" to={signInHref}>
          {renderIcon(COPY_ICON_PATH)}
          {SIGN_IN_TO_COPY_TEXT}
        </Link>
      )}
    </div>
  );
};

export default BoardActions;
