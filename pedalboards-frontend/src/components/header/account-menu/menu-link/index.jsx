// Dependencies
import { Link } from 'react-router';

// Components
import MenuIcon from '../menu-icon';

/**
 * Props of {@link MenuLink}.
 *
 * @typedef {Object} MenuLinkProps
 * @property {string} [label=''] - Text of the item.
 * @property {string} [iconPath=''] - Path of its icon.
 * @property {string} [to] - Page of the site it opens.
 * @property {string} [href] - Address of another site it opens, used without `to`.
 * @property {() => void} [onSelect] - Called when the item is followed, to close the menu.
 */

/**
 * Item of the account menu that opens a page: a link of the router for a page of the site, or a
 * plain link for another site, such as the admin. It takes the focus with the arrows of the menu
 * only. Nothing shows without an address. Must be rendered inside a router.
 *
 * @param {MenuLinkProps} props
 */
const MenuLink = ({
  label = '', iconPath = '', to, href, onSelect
}) => {
  const content = (
    <>
      <MenuIcon path={iconPath} />
      {label}
    </>
  );
  const handleClick = () => onSelect?.();

  if (to) {
    return (
      <Link to={to} role="menuitem" tabIndex={-1} className="account-menu-item" onClick={handleClick}>
        {content}
      </Link>
    );
  }
  if (!href) return null;

  return (
    <a href={href} role="menuitem" tabIndex={-1} className="account-menu-item" onClick={handleClick}>
      {content}
    </a>
  );
};

export default MenuLink;
