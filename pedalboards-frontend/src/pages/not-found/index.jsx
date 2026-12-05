// Dependencies
import { Link, useLocation, useNavigate } from 'react-router';

// Components
import NotFoundArt from './not-found-art';

// Constants
import {
  SEARCH_ICON_HANDLE_PATH, SEARCH_ICON_SIZE, SEARCH_ICON_VIEW_BOX
} from '../../components/search/constants';
import { BOARD_PATHNAME, PLUGINS_PATHNAME } from '../../constants/routes';
import { MAX_SEARCH_TEXT_LENGTH } from '../../constants/search';
import {
  BACK_TEXT,
  BOARD_TEXT,
  EYEBROW_TEXT,
  PAGE_NAME,
  PATH_TEXT_START,
  SEARCH_BUTTON_TEXT,
  SEARCH_FORM_LABEL,
  SEARCH_PLACEHOLDER,
  SEARCH_TEXT_FIELD,
  TITLE_TEXT
} from './constants';

// Utils
import { buildPageTitle } from '../../utils/page-title';
import { buildSearchLink, buildShownPath, pickHelpEnd } from './utils';

// Style
import './style.scss';

// Title of the tab
const PAGE_TITLE = buildPageTitle(PAGE_NAME);

/**
 * Page of a path that leads nowhere, such as an unknown path or the page of a plugin that the API
 * does not know: an unplugged pedal, the path asked for, a search of the catalogue and a link
 * back to it. It renders inside a router, from which it reads the path, and asks search engines
 * not to index it.
 */
const NotFound = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleSubmit = (event) => {
    event.preventDefault();
    navigate(buildSearchLink(new FormData(event.currentTarget).get(SEARCH_TEXT_FIELD)));
  };

  return (
    <div className="not-found-page">
      <title>{PAGE_TITLE}</title>
      <meta name="robots" content="noindex" />
      <NotFoundArt />
      <div className="not-found-text">
        <p className="not-found-eyebrow">{EYEBROW_TEXT}</p>
        <h1 tabIndex={-1}>{TITLE_TEXT}</h1>
        <p className="not-found-help">
          {PATH_TEXT_START}
          {' '}
          <code className="not-found-path">{buildShownPath(pathname)}</code>
          {'. '}
          {pickHelpEnd(pathname)}
        </p>
        <form
          className="not-found-search"
          role="search"
          aria-label={SEARCH_FORM_LABEL}
          onSubmit={handleSubmit}
        >
          <label className="not-found-search-field">
            <svg
              className="not-found-search-icon"
              width={SEARCH_ICON_SIZE}
              height={SEARCH_ICON_SIZE}
              viewBox={SEARCH_ICON_VIEW_BOX}
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="11" cy="11" r="7" />
              <path d={SEARCH_ICON_HANDLE_PATH} />
            </svg>
            <span className="visually-hidden">{SEARCH_FORM_LABEL}</span>
            <input
              className="not-found-search-input"
              type="search"
              name={SEARCH_TEXT_FIELD}
              placeholder={SEARCH_PLACEHOLDER}
              maxLength={MAX_SEARCH_TEXT_LENGTH}
              enterKeyHint="search"
            />
          </label>
          <button className="not-found-search-button" type="submit">{SEARCH_BUTTON_TEXT}</button>
        </form>
        <div className="not-found-links">
          <Link className="not-found-link" to={PLUGINS_PATHNAME}>{BACK_TEXT}</Link>
          <Link className="not-found-link" to={BOARD_PATHNAME}>{BOARD_TEXT}</Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
