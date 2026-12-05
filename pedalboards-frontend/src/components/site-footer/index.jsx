// Dependencies
import { Link } from 'react-router';

// Constants
import { GITHUB_MARK_PATH, HEADER_ICON_VIEW_BOX } from '../header/constants';
import { OWNER_NAME, OWNER_SITE_URL } from '../../constants/owner';
import { REPOSITORY_URL } from '../../constants/repository';
import {
  CREDIT_TEXT, FOOTER_LINKS, FOOTER_NAV_LABEL, SOURCE_ICON_SIZE, SOURCE_LABEL
} from './constants';

// Style
import './style.scss';

/**
 * Footer of every page: the credit of the owner, and the links to the privacy page, the terms of
 * use, the legal notice and the source of the site. Must be rendered inside a router.
 */
const SiteFooter = () => (
  <footer className="site-footer">
    <div className="site-footer-inner">
      <p className="site-footer-credit">
        {CREDIT_TEXT}
        {' '}
        <a className="site-footer-owner" href={OWNER_SITE_URL}>{OWNER_NAME}</a>
      </p>
      <nav className="site-footer-nav" aria-label={FOOTER_NAV_LABEL}>
        {FOOTER_LINKS.map(({ to, label }) => (
          <Link key={to} className="site-footer-link" to={to}>{label}</Link>
        ))}
        <a className="site-footer-link" href={REPOSITORY_URL}>
          <svg
            className="site-footer-icon"
            width={SOURCE_ICON_SIZE}
            height={SOURCE_ICON_SIZE}
            viewBox={HEADER_ICON_VIEW_BOX}
            aria-hidden="true"
            focusable="false"
          >
            <path d={GITHUB_MARK_PATH} />
          </svg>
          {SOURCE_LABEL}
        </a>
      </nav>
    </div>
  </footer>
);

export default SiteFooter;
