// Dependencies
import { Link } from 'react-router';

// Components
import ModalDialog from '../../../components/modal-dialog';

// Constants
import { MY_BOARDS_PATHNAME } from '../../../constants/routes';
import {
  DESCRIPTION_END, DESCRIPTION_START, KEEP_HERE_TEXT, NO_ACCOUNT_NOTE, PROMPT_TITLE, SIGN_IN_TEXT
} from './constants';

// Utils
import { toShownBoardName } from '../../../redux/board/utils';
import { buildSignInHref } from '../../../utils/sign-in-link';

// Style
import './style.scss';

// The sign-in comes back to My pedalboards, whose banner offers to add the board of this browser
const SIGN_IN_HREF = buildSignInHref(MY_BOARDS_PATHNAME);

/**
 * Props of {@link SavePrompt}.
 *
 * @typedef {Object} SavePromptProps
 * @property {string} [boardName=''] - Name of the board, which the description names.
 * @property {() => void} [onKeepHere] - Called by the button that keeps the board in the browser.
 * @property {() => void} [onClose] - Called to close the dialog.
 */

/**
 * Dialog that the save button of a signed-out visitor opens: signing in keeps the board on every
 * device, and the other button keeps it in this browser only, as the site did before accounts.
 *
 * @param {SavePromptProps} props
 */
const SavePrompt = ({ boardName = '', onKeepHere, onClose }) => (
  <ModalDialog
    title={PROMPT_TITLE}
    description={`${DESCRIPTION_START} ${toShownBoardName(boardName)} ${DESCRIPTION_END}`}
    className="save-prompt"
    onClose={onClose}
  >
    <div className="save-prompt-actions">
      <Link className="save-prompt-sign-in" to={SIGN_IN_HREF} data-autofocus="true">{SIGN_IN_TEXT}</Link>
      <button
        type="button"
        className="save-prompt-keep"
        onClick={() => {
          if (typeof onKeepHere === 'function') onKeepHere();
        }}
      >
        {KEEP_HERE_TEXT}
      </button>
    </div>
    <p className="save-prompt-note">{NO_ACCOUNT_NOTE}</p>
  </ModalDialog>
);

export default SavePrompt;
