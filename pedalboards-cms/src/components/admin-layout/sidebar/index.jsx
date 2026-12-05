// Dependencies
import { NavLink } from 'react-router';

// Components
import LineIcon from './line-icon';
import ThemeButton from 'pedalboards-frontend/src/components/theme-button';

// Hooks
import useMenu from './hooks/useMenu';

// Constants
import {
  ADMIN_BADGE,
  BRAND_NAME,
  EXTERNAL_ICON_PATH,
  MENU_BUTTON_TEXT,
  MENU_ICON_PATH,
  MENU_ID,
  NAV_LINKS,
  NAVIGATION_LABEL,
  SIGN_OUT_ICON_PATH,
  SIGN_OUT_TEXT,
  VIEW_SITE_TEXT
} from './constants';
import { PLUGINS_PATH, SIGN_OUT_PATH } from '../../../utils/admin-paths/constants';

// Utils
import { Env } from '../../../utils';

// Style
import './style.scss';

/**
 * Side bar of every page of the admin: the logo, the links to its pages and to the site, the
 * sign-out link and the theme button. On a phone it becomes a bar at the top, whose menu button
 * shows the links.
 *
 * @returns {import('react').ReactElement} The side bar.
 */
const Sidebar = () => {
  const { isOpen, toggle } = useMenu();
  const siteUrl = Env.get('frontend');

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <NavLink to={PLUGINS_PATH} className="sidebar-brand">
          <span className="sidebar-brand-led" aria-hidden="true" />
          {BRAND_NAME}
          <span className="sidebar-badge">{ADMIN_BADGE}</span>
        </NavLink>
        <button
          type="button"
          className="sidebar-menu-button"
          aria-expanded={isOpen}
          aria-controls={MENU_ID}
          onClick={toggle}
        >
          <LineIcon path={MENU_ICON_PATH} />
          {MENU_BUTTON_TEXT}
        </button>
      </div>
      <div id={MENU_ID} className="sidebar-menu" data-open={isOpen}>
        <nav className="sidebar-nav" aria-label={NAVIGATION_LABEL}>
          {NAV_LINKS.map(({ to, text, iconPath, end }) => (
            <NavLink key={to} to={to} end={end} className="sidebar-link">
              <LineIcon path={iconPath} />
              {text}
            </NavLink>
          ))}
          <a href={siteUrl} className="sidebar-link">
            <LineIcon path={EXTERNAL_ICON_PATH} />
            {VIEW_SITE_TEXT}
          </a>
        </nav>
        <div className="sidebar-actions">
          <a href={SIGN_OUT_PATH} className="sidebar-sign-out">
            <LineIcon path={SIGN_OUT_ICON_PATH} />
            {SIGN_OUT_TEXT}
          </a>
          <ThemeButton />
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
