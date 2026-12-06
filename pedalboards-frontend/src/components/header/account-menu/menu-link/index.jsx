// Dependencies
import { Link } from 'react-router';

// Components
import MenuIcon from '../menu-icon';

// Constants
import { PENDING_COUNT_LABEL } from '../constants';

// Utils
import { buildBadgeLinkName, formatBadgeCount } from '../../../../utils/badge-count';

/**
 * Props of {@link MenuLink}.
 *
 * @typedef {Object} MenuLinkProps
 * @property {string} [label=''] - Text of the item.
 * @property {string} [iconPath=''] - Path of its icon.
 * @property {string} [to] - Page of the site it opens.
 * @property {string} [href] - Address of another site it opens, used without `to`.
 * @property {number} [count] - Proposals waiting, shown in a badge after the text; no badge when
 *   it is not a positive integer.
 * @property {() => void} [onSelect] - Called when the item is followed, to close the menu.
 */

/**
 * Item of the account menu that opens a page: a link of the router for a page of the site, or a
 * plain link for another site, such as the admin. It takes the focus with the arrows of the menu
 * only. A count shows in a badge, which its name reads, such as "Review queue (3 waiting)".
 * Nothing shows without an address. Must be rendered inside a router.
 *
 * @param {MenuLinkProps} props
 */
const MenuLink = ({
  label = '', iconPath = '', to, href, count, onSelect
}) => {
  const badge = formatBadgeCount(count);
  const name = buildBadgeLinkName({ label, badge, countLabel: PENDING_COUNT_LABEL });
  const content = (
    <>
      <MenuIcon path={iconPath} />
      {label}
      {badge && <span className="account-menu-count" aria-hidden="true">{badge}</span>}
    </>
  );
  const handleClick = () => onSelect?.();

  if (to) {
    return (
      <Link to={to} role="menuitem" tabIndex={-1} className="account-menu-item" aria-label={name} onClick={handleClick}>
        {content}
      </Link>
    );
  }
  if (!href) return null;

  return (
    <a href={href} role="menuitem" tabIndex={-1} className="account-menu-item" aria-label={name} onClick={handleClick}>
      {content}
    </a>
  );
};

export default MenuLink;
