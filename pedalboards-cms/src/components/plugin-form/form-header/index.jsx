// Dependencies
import { Link } from 'react-router';

// Constants
import { PLUGINS_PATH } from '../../../utils/admin-paths/constants';
import {
  ADD_TITLE, BREADCRUMB_LABEL, EDIT_TITLE_START, FORM_SUBTITLES, LIST_CRUMB, UNSAVED_PILL
} from './constants';

// Utils
import { isNonEmptyText } from '../../../utils/text';

// Style
import './style.scss';

/**
 * Gives the title of the form: "Add a plugin" without a plugin, else "Edit" and its title.
 *
 * @param {unknown} pluginTitle - Saved title of the edited plugin.
 * @returns {string} The title.
 */
const toDefaultTitle = (pluginTitle) => {
  const isNew = typeof pluginTitle !== 'string' || pluginTitle.trim() === '';

  return isNew ? ADD_TITLE : `${EDIT_TITLE_START} ${pluginTitle}`;
};

/**
 * @typedef {object} FormHeaderProps
 * @property {string} [pluginTitle=''] - Saved title of the edited plugin; empty for a new plugin.
 * @property {boolean} [isDirty=false] - Whether a field changed since the last save.
 * @property {string} [listPath] - Address of the list that the trail leads back to: the plugins of
 *   the catalogue by default.
 * @property {string} [listCrumb] - Text of that step of the trail.
 * @property {string} [title] - Title in place of "Add a plugin" or "Edit <plugin>".
 * @property {string} [subtitle] - Sentence under the title in place of what saving does.
 */

/**
 * Head of the plugin form: the trail back to the list, the title and what saving does, and a pill
 * while there are unsaved changes.
 *
 * @param {FormHeaderProps} props
 * @returns {import('react').ReactElement} The head.
 */
const FormHeader = ({
  pluginTitle = '', isDirty = false, listPath = PLUGINS_PATH, listCrumb = LIST_CRUMB, title = '', subtitle = ''
}) => {
  const isNew = typeof pluginTitle !== 'string' || pluginTitle.trim() === '';
  const shownTitle = isNonEmptyText(title) ? title : toDefaultTitle(pluginTitle);
  // The trail ends on the plugin, or on the title of a form that has none yet
  const crumb = isNew ? shownTitle : pluginTitle;
  const defaultSubtitle = isNew ? FORM_SUBTITLES.add : FORM_SUBTITLES.edit;

  return (
    <header className="form-header">
      <nav aria-label={BREADCRUMB_LABEL} className="form-header-crumbs">
        <Link to={listPath}>{listCrumb}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{crumb}</span>
      </nav>
      <div className="form-header-title">
        <div>
          <h1>{shownTitle}</h1>
          <p>{isNonEmptyText(subtitle) ? subtitle : defaultSubtitle}</p>
        </div>
        {isDirty === true && <span className="form-header-pill">{UNSAVED_PILL}</span>}
      </div>
    </header>
  );
};

export default FormHeader;
