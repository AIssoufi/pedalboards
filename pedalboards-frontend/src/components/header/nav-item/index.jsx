// Dependencies
import { Link, useLocation } from 'react-router';

// Utils
import { getCurrentState } from './utils';
import { buildBadgeLinkName, formatBadgeCount } from '../../../utils/badge-count';

// Style
import './style.scss';

/**
 * Props of {@link NavItem}.
 *
 * @typedef {Object} NavItemProps
 * @property {string} [to] - Path the link leads to. @default '/'
 * @property {string} [label] - Text of the link.
 * @property {string[]} [sectionPaths] - Paths under which the link is the current one, such as the
 *   pages of the plugins for the catalogue. @default []
 * @property {number} [count] - Number shown in a badge after the text, such as the pedals of the
 *   board; no badge when it is not a positive integer.
 * @property {string} [countLabel] - What the count counts, read after it by screen readers, such as
 *   `pedals`.
 */

/**
 * Link of the main navigation. It is highlighted, and tells screen readers so, on its page and
 * on the other pages of its section, and may show a count in a badge. Must be rendered inside a
 * router.
 *
 * @param {NavItemProps} props
 */
const NavItem = ({
  to = '/', label = '', sectionPaths = [], count, countLabel = ''
}) => {
  const { pathname } = useLocation();
  const current = getCurrentState({ pathname, to, sectionPaths });
  const badge = formatBadgeCount(count);

  return (
    <Link
      className={current ? 'nav-item active' : 'nav-item'}
      to={to}
      aria-current={current}
      aria-label={buildBadgeLinkName({ label, badge, countLabel })}
    >
      {label}
      {badge && <span className="nav-item-badge" aria-hidden="true">{badge}</span>}
    </Link>
  );
};

export default NavItem;
