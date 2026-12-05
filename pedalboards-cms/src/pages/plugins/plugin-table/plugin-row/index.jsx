// Dependencies
import { Link } from 'react-router';

// Components
import GhostPedal from 'pedalboards-frontend/src/components/ghost-pedal';
import LineIcon from '../../../../components/line-icon';

// Constants
import { GHOST_PEDAL_TONES } from 'pedalboards-frontend/src/components/ghost-pedal/constants';
import { LINE_ICONS } from '../../../../components/line-icon/constants';
import {
  ACTION_ICON_SIZE,
  DELETE_ACTION,
  DRAWN_KNOB_COUNT,
  EDIT_ACTION,
  VIEW_ACTION,
  VIEW_DESTINATION,
  VIEW_TITLE
} from './constants';

// Utils
import { getPluginTitle } from 'pedalboards-frontend/src/utils/plugin-title';
import { toPluginCategories } from 'pedalboards-frontend/src/utils/plugin-categories';
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toEditPluginPath } from '../../../../utils/admin-paths';
import { buildSitePluginUrl } from '../../../../utils/site-plugin-url';
import { pickPictureUrl } from '../../../../utils/plugin-picture-url';
import { toPluginActionLabel } from './utils';

// Style
import './style.scss';

/**
 * @typedef {object} PluginRowProps
 * @property {Object} [plugin] - Plugin of the row, as the API gives it.
 * @property {string} [siteUrl=''] - Address of the site, which the view link opens.
 * @property {(plugin: Object) => void} [onDelete] - Called with the plugin by its delete button,
 *   which asks before deleting it.
 */

/**
 * Row of the plugin table: the picture of the pedal, the title of the plugin with its id, its
 * brand, its categories, and the links that edit it and show it on the site, and the button that
 * deletes it. The title heads the row for screen readers, and each action names the plugin.
 *
 * @param {PluginRowProps} props - The plugin, the address of the site and the delete callback.
 * @returns {import('react').ReactElement} The row.
 */
const PluginRow = ({ plugin, siteUrl = '', onDelete }) => {
  const id = plugin?._id;
  const title = getPluginTitle(plugin);
  const pictureUrl = pickPictureUrl(plugin);
  const categories = toPluginCategories(plugin?.categories);
  const brand = isNonBlankText(plugin?.brand) ? plugin.brand : '';
  const hasId = isNonBlankText(id);

  const handleDelete = () => {
    if (typeof onDelete === 'function') onDelete(plugin);
  };

  return (
    <tr className="plugin-row">
      <td className="plugin-row-pedal">
        {/* The title of the row names the plugin */}
        {pictureUrl
          ? <img src={pictureUrl} alt="" loading="lazy" />
          : <GhostPedal tone={GHOST_PEDAL_TONES.STRONG} knobCount={DRAWN_KNOB_COUNT} />}
      </td>
      <th className="plugin-row-name" scope="row">
        <Link to={toEditPluginPath(id)} className="plugin-row-title">{title}</Link>
        {hasId && <span className="plugin-row-id">{id}</span>}
      </th>
      <td className="plugin-row-brand">{brand}</td>
      <td>
        {categories.length > 0 && (
          <ul className="plugin-row-categories">
            {categories.map(category => <li key={category}>{category}</li>)}
          </ul>
        )}
      </td>
      <td>
        <div className="plugin-row-actions">
          <Link
            to={toEditPluginPath(id)}
            className="btn plugin-row-action"
            aria-label={toPluginActionLabel({ action: EDIT_ACTION, pluginName: title })}
          >
            <LineIcon path={LINE_ICONS.edit} size={ACTION_ICON_SIZE} />
            {EDIT_ACTION}
          </Link>
          <a
            href={buildSitePluginUrl({ siteUrl, id })}
            target="_blank"
            rel="noopener noreferrer"
            className="btn plugin-row-action plugin-row-icon-action"
            aria-label={toPluginActionLabel({
              action: VIEW_ACTION,
              pluginName: title,
              destination: VIEW_DESTINATION,
              opensInNewTab: true
            })}
            title={VIEW_TITLE}
          >
            <LineIcon path={LINE_ICONS.external} size={ACTION_ICON_SIZE} />
          </a>
          <button
            type="button"
            className="btn plugin-row-action plugin-row-icon-action plugin-row-delete"
            aria-label={toPluginActionLabel({ action: DELETE_ACTION, pluginName: title })}
            title={DELETE_ACTION}
            onClick={handleDelete}
          >
            <LineIcon path={LINE_ICONS.trash} size={ACTION_ICON_SIZE} />
          </button>
        </div>
      </td>
    </tr>
  );
};

export default PluginRow;
