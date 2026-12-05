// Dependencies
import { useSelector } from 'react-redux';
import { Link } from 'react-router';

// Components
import NavItem from './nav-item';
import ThemeButton from '../theme-button';

// Hooks
import useCollapsibleMenu from './hooks/useCollapsibleMenu';

// Redux
import { selectBoardPedalCount } from '../../redux/board/slice';

// Constants
import { REPOSITORY_URL } from '../../constants/repository';
import { PLUGINS_PATHNAME } from '../../constants/routes';
import { SITE_NAME } from '../../utils/page-title/constants';
import {
  ADMIN_PANEL_LABEL,
  GITHUB_MARK_PATH,
  HEADER_ICON_SIZE,
  HEADER_ICON_VIEW_BOX,
  MAIN_NAV_LABEL,
  MENU_BUTTON_LABEL,
  MENU_CLOSE_ICON_PATH,
  MENU_OPEN_ICON_PATH,
  MENU_PANEL_ID,
  NAV_ITEMS,
  REPOSITORY_LABEL
} from './constants';

// Utils
import { Env } from '../../utils';
import { getAdminPanelUrl } from './utils';

// Style
import './style.scss';

// The CMS is not deployed with the site: without its address, the header leaves its link out
const ADMIN_PANEL_URL = getAdminPanelUrl(Env.get('backend'));
const HAS_ADMIN_PANEL = ADMIN_PANEL_URL !== null;

/**
 * Bar at the top of every page: the logo, which leads to the catalogue, the main navigation, the
 * links to the repository and, when the CMS has an address, to its admin panel, then the button
 * that switches the theme. My pedalboard counts the pedals of the board in a badge. On small
 * screens a menu button shows and hides the navigation and the links. Must be rendered inside a
 * router and inside the Redux store.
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
          <div className="site-header-links">
            {HAS_ADMIN_PANEL && (
              <a
                className="site-header-link"
                href={ADMIN_PANEL_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                {ADMIN_PANEL_LABEL}
              </a>
            )}
            <a className="site-header-link" href={REPOSITORY_URL}>
              <svg
                className="site-header-mark-icon"
                width={HEADER_ICON_SIZE}
                height={HEADER_ICON_SIZE}
                viewBox={HEADER_ICON_VIEW_BOX}
                aria-hidden="true"
                focusable="false"
              >
                <path d={GITHUB_MARK_PATH} />
              </svg>
              {REPOSITORY_LABEL}
            </a>
          </div>
        </div>
        <ThemeButton />
      </div>
    </header>
  );
};

export default Header;
