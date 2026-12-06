// Constants
import { ADMIN_PATHS } from '../../../utils/admin-href/constants';
import {
  ICON_VIEW_BOX, MY_PLUGINS_TEXT, PLUS_ICON_PATH, PLUS_ICON_SIZE, PROPOSE_TEXT
} from './constants';

// Utils
import { buildAdminHref } from '../../../utils/admin-href';

// Style
import './style.scss';

/**
 * Props of {@link PluginLinks}.
 *
 * @typedef {Object} PluginLinksProps
 * @property {string|null} [adminOrigin=null] - Address of the admin, empty or null where it is not
 *   deployed.
 * @property {boolean} [isAuthor=false] - Whether the member is the author of plugins of the
 *   library, who also gets the link to their plugins.
 */

/**
 * Links of the Plugins section to the author space of the admin: the form that proposes a plugin,
 * then, for an author, their plugins and proposals.
 *
 * @param {PluginLinksProps} props
 * @returns {import('react').ReactElement|null} The links, or nothing where the admin has no address.
 */
const PluginLinks = ({ adminOrigin = null, isAuthor = false }) => {
  const proposeHref = buildAdminHref({ adminOrigin, path: ADMIN_PATHS.PROPOSE_PLUGIN });
  if (proposeHref === null) return null;

  return (
    <div className="plugin-links">
      <a className="plugin-links-propose" href={proposeHref}>
        <svg width={PLUS_ICON_SIZE} height={PLUS_ICON_SIZE} viewBox={ICON_VIEW_BOX} aria-hidden="true" focusable="false">
          <path d={PLUS_ICON_PATH} />
        </svg>
        {PROPOSE_TEXT}
      </a>
      {isAuthor === true && (
        <a className="plugin-links-mine" href={buildAdminHref({ adminOrigin, path: ADMIN_PATHS.MY_PLUGINS })}>
          {MY_PLUGINS_TEXT}
        </a>
      )}
    </div>
  );
};

export default PluginLinks;
