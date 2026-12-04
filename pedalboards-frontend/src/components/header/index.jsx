// Components
import { NavLink, Link } from 'react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faTableList } from '@fortawesome/free-solid-svg-icons';
import ThemeButton from '../theme-button';

// Constants
import { HOME_PATHNAME, PLUGINS_PATHNAME } from '../../constants/routes';
import { AUTHOR_CREDIT, AUTHOR_URL } from './constants';

// Utils
import { Env } from '../../utils';
import { getAdminPanelUrl } from './utils';

// Style
import './style.scss';

// The CMS is not deployed with the site: without its address, the header leaves its link out
const ADMIN_PANEL_URL = getAdminPanelUrl(Env.get('backend'));
const HAS_ADMIN_PANEL = ADMIN_PANEL_URL !== null;

/**
 * Bar at the top of every page: the menu icon, which leads home on small screens, the credit of
 * the author, the link to the plugins, when the CMS has an address the link to its admin
 * panel, and the button that switches the theme.
 */
const Header = () => (
  <nav className="toolbar">
    <div className="toolbar-content">
      <Link to={HOME_PATHNAME} className="mobile-menu-button" aria-label="Home">
        <span className="icon-bar" />
        <span className="icon-bar" />
        <span className="icon-bar" />
      </Link>
      <div className="toolbar-brand-container">
        <div className="toolbar-brand">
          <a className="logo" href={AUTHOR_URL}>
            {AUTHOR_CREDIT}
          </a>
        </div>
      </div>
      <div className="toolbar-option-container">
        {/* NavLink adds the active class while the URL is under /plugins */}
        <NavLink className="toolbar-option" to={PLUGINS_PATHNAME}>
          <FontAwesomeIcon icon={faTableList} widthAuto />
          <span>Plugins</span>
        </NavLink>
        {HAS_ADMIN_PANEL && (
          <a
            className="toolbar-option"
            href={ADMIN_PANEL_URL}
            rel="noopener noreferrer"
            target="_blank"
          >
            <FontAwesomeIcon icon={faUser} widthAuto />
            <span>Admin Panel</span>
          </a>
        )}
      </div>
      <ThemeButton />
    </div>
  </nav>
);

export default Header;
