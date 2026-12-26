// Dependencies
import { Link } from 'react-router';

// Constants
import { PLUGINS_PATH } from '../../../utils/admin-paths/constants';
import { CANCEL_TEXT, SAVE_TEXTS } from './constants';

// Utils
import { isNonEmptyText } from '../../../utils/text';

// Style
import './style.scss';

/**
 * Gives the text of the submit button.
 *
 * @param {Object} params
 * @param {boolean} params.isNew - Whether the form creates a plugin.
 * @param {string} params.submitText - Text given by the form, if any.
 * @returns {string} That text, or the text of a creation or of a save.
 */
const toSubmitText = ({ isNew, submitText }) => {
  if (isNonEmptyText(submitText)) return submitText;

  return isNew === true ? SAVE_TEXTS.create : SAVE_TEXTS.update;
};

/**
 * @typedef {object} SaveBarProps
 * @property {string} [status=''] - State of the form, such as "You have unsaved changes.".
 * @property {boolean} [isNew=false] - Whether the form creates a plugin.
 * @property {boolean} [isSaving=false] - Whether a save is under way, which the button tells
 *   without leaving the focus.
 * @property {string} [cancelTo] - Address that Cancel leads to: the list of the plugins by default.
 * @property {string} [submitText] - Text of the button in place of "Create plugin" or "Save changes".
 * @property {import('react').ReactNode} [alert] - Answer to the last press of the button that names
 *   no field to fix, such as the failure of the save: a `FormAlert`, on a line above the rest.
 * @property {import('react').ReactNode} [children] - What stands above the bar and follows its
 *   height, such as the toast of the form.
 */

/**
 * Bar at the bottom of the plugin form, which stays in view: the state of the form, the link back
 * to the list and the button that submits the form, under what the last press of it met.
 *
 * @param {SaveBarProps} props
 * @returns {import('react').ReactElement} The bar.
 */
const SaveBar = ({
  status = '',
  isNew = false,
  isSaving = false,
  cancelTo = PLUGINS_PATH,
  submitText = '',
  alert = null,
  children = null
}) => (
  <div className="save-bar">
    <div className="save-bar-content">
      {alert && <div className="save-bar-alert">{alert}</div>}
      <p className="save-bar-status" role="status">{status}</p>
      <div className="save-bar-actions">
        <Link to={cancelTo} className="btn save-bar-cancel">{CANCEL_TEXT}</Link>
        <button
          type="submit"
          className="btn bg-primary save-bar-save"
          aria-disabled={isSaving === true}
        >
          {toSubmitText({ isNew, submitText })}
        </button>
      </div>
    </div>
    {children}
  </div>
);

export default SaveBar;
