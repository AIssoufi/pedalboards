// Constants
import { MENU_ICON_SIZE, MENU_ICON_VIEW_BOX } from '../constants';

/**
 * Props of {@link MenuIcon}.
 *
 * @typedef {Object} MenuIconProps
 * @property {string} [path=''] - Path of the icon, in MENU_ICON_VIEW_BOX.
 * @property {number} [size=MENU_ICON_SIZE] - Side of the icon, in pixels.
 * @property {string} [className='account-menu-icon'] - Class of the icon.
 */

/**
 * Line icon of the account menu, drawn in the color of its text. Screen readers skip it: the item
 * that shows it names itself.
 *
 * @param {MenuIconProps} props
 */
const MenuIcon = ({ path = '', size = MENU_ICON_SIZE, className = 'account-menu-icon' }) => (
  <svg
    className={className}
    width={size}
    height={size}
    viewBox={MENU_ICON_VIEW_BOX}
    aria-hidden="true"
    focusable="false"
  >
    <path d={path} />
  </svg>
);

export default MenuIcon;
