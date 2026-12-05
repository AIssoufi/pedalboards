// Dependencies
import { Link } from 'react-router';

// Constants
import { PLUGINS_PATH } from '../../../utils/admin-paths/constants';
import {
  ADD_TITLE, BREADCRUMB_LABEL, EDIT_TITLE_START, FORM_SUBTITLES, LIST_CRUMB, UNSAVED_PILL
} from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} FormHeaderProps
 * @property {string} [pluginTitle=''] - Saved title of the edited plugin; empty for a new plugin.
 * @property {boolean} [isDirty=false] - Whether a field changed since the last save.
 */

/**
 * Head of the plugin form: the trail back to the list, the title and what saving does, and a pill
 * while there are unsaved changes.
 *
 * @param {FormHeaderProps} props
 * @returns {import('react').ReactElement} The head.
 */
const FormHeader = ({ pluginTitle = '', isDirty = false }) => {
  const isNew = typeof pluginTitle !== 'string' || pluginTitle.trim() === '';
  const crumb = isNew ? ADD_TITLE : pluginTitle;
  const title = isNew ? ADD_TITLE : `${EDIT_TITLE_START} ${pluginTitle}`;

  return (
    <header className="form-header">
      <nav aria-label={BREADCRUMB_LABEL} className="form-header-crumbs">
        <Link to={PLUGINS_PATH}>{LIST_CRUMB}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{crumb}</span>
      </nav>
      <div className="form-header-title">
        <div>
          <h1>{title}</h1>
          <p>{isNew ? FORM_SUBTITLES.add : FORM_SUBTITLES.edit}</p>
        </div>
        {isDirty === true && <span className="form-header-pill">{UNSAVED_PILL}</span>}
      </div>
    </header>
  );
};

export default FormHeader;
