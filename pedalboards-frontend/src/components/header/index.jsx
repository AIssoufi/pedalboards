// Dependencies
import { useSelector } from 'react-redux';
import { Link } from 'react-router';

// Components
import AccountMenu from './account-menu';
import LogoMark from '../logo-mark';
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

// Style
import './style.scss';

// Address of the admin, whose pages the menu of a member opens; empty where the build gives none
const ADMIN_ORIGIN = Env.get('backend');

/**
 * Bar at the top of every page: the logo, its mark and the name of the site in live text, which
 * leads to the catalogue, the main navigation, the button that switches the theme, and the
 * account: Sign in, or the menu of the member. My pedalboard counts the pedals of the board in a
 * badge. On small screens a menu button shows and hides the navigation; on the narrowest phones
 * the logo shows its mark alone, its name left to screen readers. Must be rendered inside a router
 * and inside the Redux store.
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
          <LogoMark />
          <span className="site-logo-name">{SITE_NAME}</span>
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
        {/* eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-static-element-interactions */}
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
        <AccountMenu adminOrigin={ADMIN_ORIGIN} />
      </div>
    </header>
  );
};

export default Header;
