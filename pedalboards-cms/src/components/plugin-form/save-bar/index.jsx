// Dependencies
import { Link } from 'react-router';

// Constants
import { PLUGINS_PATH } from '../../../utils/admin-paths/constants';
import { CANCEL_TEXT, SAVE_TEXTS } from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} SaveBarProps
 * @property {string} [status=''] - State of the form, such as "You have unsaved changes.".
 * @property {boolean} [isNew=false] - Whether the form creates a plugin.
 * @property {boolean} [isSaving=false] - Whether a save is under way, which the button tells
 *   without leaving the focus.
 */

/**
 * Bar at the bottom of the plugin form, which stays in view: the state of the form, the link back
 * to the list and the button that submits the form.
 *
 * @param {SaveBarProps} props
 * @returns {import('react').ReactElement} The bar.
 */
const SaveBar = ({ status = '', isNew = false, isSaving = false }) => (
  <div className="save-bar">
    <p className="save-bar-status" role="status">{status}</p>
    <div className="save-bar-actions">
      <Link to={PLUGINS_PATH} className="btn save-bar-cancel">{CANCEL_TEXT}</Link>
      <button
        type="submit"
        className="btn bg-primary save-bar-save"
        aria-disabled={isSaving === true}
      >
        {isNew === true ? SAVE_TEXTS.create : SAVE_TEXTS.update}
      </button>
    </div>
  </div>
);

export default SaveBar;
