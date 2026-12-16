// Dependencies
import { NavLink } from 'react-router';

// Components
import LineIcon from '../../line-icon';
import LogoMark from 'pedalboards-frontend/src/components/logo-mark';
import MemberCard from './member-card';
import SignOutButton from '../sign-out-button';
import ThemeButton from 'pedalboards-frontend/src/components/theme-button';

// Hooks
import useMenu from './hooks/useMenu';
import usePendingCount from './hooks/usePendingCount';

// Constants
import {
  AUTHOR_SPACE, BRAND_NAME, MENU_BUTTON_TEXT, MENU_ID, OWNER_SPACE, PENDING_COUNT_SUFFIX, VIEW_SITE_TEXT
} from './constants';
import { LINE_ICONS } from '../../line-icon/constants';

// Utils
import { Env } from '../../../utils';
import { isOwner, toHomePath } from '../../../utils/roles';

// Style
import './style.scss';

/**
 * @typedef {Object} SidebarProps
 * @property {import('./member-card').SignedInMember | null} [member] - The signed-in member.
 */

/**
 * Side bar of every page of the admin: the logo, its mark then the name in live text and the badge
 * of the space, the links to the pages of the space of the member and to the site, then who is
 * signed in, the sign-out button and the theme button. The owner gets the space of the catalogue,
 * with the count of the proposals waiting beside the review queue; a member or an author gets the
 * author space. On a phone it becomes a bar at the top, whose menu button shows the rest.
 *
 * @param {SidebarProps} props
 * @returns {import('react').ReactElement} The side bar.
 */
const Sidebar = ({ member = null }) => {
  const { isOpen, toggle } = useMenu();
  const siteUrl = Env.get('frontend');
  const isOwnerSpace = isOwner(member);
  const { badge, navigationLabel, links } = isOwnerSpace ? OWNER_SPACE : AUTHOR_SPACE;
  const pendingCount = usePendingCount({ isEnabled: isOwnerSpace });

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <NavLink to={toHomePath(member)} className="sidebar-brand">
          <LogoMark />
          {BRAND_NAME}
          <span className="sidebar-badge">{badge}</span>
        </NavLink>
        <button
          type="button"
          className="sidebar-menu-button"
          aria-expanded={isOpen}
          aria-controls={MENU_ID}
          onClick={toggle}
        >
          <LineIcon path={LINE_ICONS.menu} />
          <span className="sidebar-menu-button-text">{MENU_BUTTON_TEXT}</span>
        </button>
      </div>
      <div id={MENU_ID} className="sidebar-menu" data-open={isOpen}>
        <nav className="sidebar-nav" aria-label={navigationLabel}>
          {links.map(({
            to, text, iconPath, end, showsPendingCount
          }) => (
            <NavLink key={to} to={to} end={end} className="sidebar-link">
              <LineIcon path={iconPath} />
              {text}
              {showsPendingCount && pendingCount > 0 && (
                <span className="sidebar-count">
                  {pendingCount}
                  <span className="visually-hidden">{PENDING_COUNT_SUFFIX}</span>
                </span>
              )}
            </NavLink>
          ))}
          <a href={siteUrl} className="sidebar-link">
            <LineIcon path={LINE_ICONS.external} />
            {VIEW_SITE_TEXT}
          </a>
        </nav>
        <div className="sidebar-footer">
          <MemberCard member={member} siteUrl={siteUrl} />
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
