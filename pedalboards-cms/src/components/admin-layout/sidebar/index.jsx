// Dependencies
import { NavLink } from 'react-router';

// Components
import LineIcon from '../../line-icon';
import MemberCard from './member-card';
import SignOutButton from '../sign-out-button';
import ThemeButton from 'pedalboards-frontend/src/components/theme-button';

// Hooks
import useMenu from './hooks/useMenu';

// Constants
import {
  ADMIN_BADGE,
  BRAND_NAME,
  MENU_BUTTON_TEXT,
  MENU_ID,
  NAV_LINKS,
  NAVIGATION_LABEL,
  VIEW_SITE_TEXT
} from './constants';
import { LINE_ICONS } from '../../line-icon/constants';
import { PLUGINS_PATH } from '../../../utils/admin-paths/constants';

// Utils
import { Env } from '../../../utils';

// Style
import './style.scss';

/**
 * @typedef {Object} SidebarProps
 * @property {import('./member-card').SignedInMember | null} [member] - The signed-in member.
 */

/**
 * Side bar of every page of the admin: the logo, the links to its pages and to the site, then who
 * is signed in, the sign-out button and the theme button. On a phone it becomes a bar at the top,
 * whose menu button shows the rest.
 *
 * @param {SidebarProps} props
 * @returns {import('react').ReactElement} The side bar.
 */
const Sidebar = ({ member = null }) => {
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
          <LineIcon path={LINE_ICONS.menu} />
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
            <LineIcon path={LINE_ICONS.external} />
            {VIEW_SITE_TEXT}
          </a>
        </nav>
        <div className="sidebar-footer">
          <MemberCard member={member} />
          <div className="sidebar-actions">
            <SignOutButton className="sidebar-sign-out" />
            <ThemeButton />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
