// Dependencies
import { useSelector } from 'react-redux';
import { Link } from 'react-router';

// Components
import AccountMenu from './account-menu';
import NavItem from './nav-item';
import ThemeButton from '../theme-button';

// Hooks
import useCollapsibleMenu from './hooks/useCollapsibleMenu';

// Redux
import { selectBoardPedalCount } from '../../redux/board/slice';

// Constants
import { PLUGINS_PATHNAME } from '../../constants/routes';
import { SITE_NAME } from '../../utils/page-title/constants';
import {
  HEADER_ICON_SIZE,
  HEADER_ICON_VIEW_BOX,
  MAIN_NAV_LABEL,
  MENU_BUTTON_LABEL,
  MENU_CLOSE_ICON_PATH,
  MENU_OPEN_ICON_PATH,
  MENU_PANEL_ID,
  NAV_ITEMS
} from './constants';

// Utils
import { Env } from '../../utils';
import { getAdminPanelUrl } from './utils';

// Style
import './style.scss';

// Address of the admin, which the menu of the owner opens; null where the build gives none
const ADMIN_PANEL_URL = getAdminPanelUrl(Env.get('backend'));

/**
 * Bar at the top of every page: the logo, which leads to the catalogue, the main navigation, the
 * button that switches the theme, and the account: Sign in, or the menu of the member. My
 * pedalboard counts the pedals of the board in a badge. On small screens a menu button shows and
 * hides the navigation. Must be rendered inside a router and inside the Redux store.
 */
const Header = () => {
  const {
    isOpen, toggle, closeOnLinkClick, buttonRef
  } = useCollapsibleMenu();
  const boardPedalCount = useSelector(selectBoardPedalCount);

  return (
    <header className="site-header">
      <div className="site-header-content">
        <Link className="site-logo" to={PLUGINS_PATHNAME}>
          <span className="site-logo-led" aria-hidden="true" />
          {SITE_NAME}
        </Link>
        <button
          ref={buttonRef}
          type="button"
          className="site-menu-button"
          aria-label={MENU_BUTTON_LABEL}
          aria-expanded={isOpen}
          aria-controls={MENU_PANEL_ID}
          onClick={toggle}
        >
          <svg
            className="site-header-line-icon"
            width={HEADER_ICON_SIZE}
            height={HEADER_ICON_SIZE}
            viewBox={HEADER_ICON_VIEW_BOX}
            aria-hidden="true"
            focusable="false"
          >
            <path d={isOpen ? MENU_CLOSE_ICON_PATH : MENU_OPEN_ICON_PATH} />
          </svg>
        </button>
        {/* Hidden on small screens until the button opens it, always shown on wide ones. It only
          listens to the clicks of its links, which Enter fires too, to close once one is followed */}
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
        <div
          id={MENU_PANEL_ID}
          className={isOpen ? 'site-menu open' : 'site-menu'}
          onClick={closeOnLinkClick}
        >
          <nav className="site-nav" aria-label={MAIN_NAV_LABEL}>
            {NAV_ITEMS.map(({
              to, label, sectionPaths, countLabel
            }) => (
              <NavItem
                key={to}
                to={to}
                label={label}
                sectionPaths={sectionPaths}
                count={countLabel ? boardPedalCount : undefined}
                countLabel={countLabel}
              />
            ))}
          </nav>
        </div>
        <ThemeButton />
        <AccountMenu adminUrl={ADMIN_PANEL_URL} />
      </div>
    </header>
  );
};

export default Header;
