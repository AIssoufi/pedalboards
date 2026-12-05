// Constants
import { ICON_SIZE, ICON_VIEW_BOX } from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} LineIconProps
 * @property {string} [path=''] - Lines of the icon, on a 24-pixel grid.
 */

/**
 * Line icon of a link or a button, drawn in the color of its text and hidden from screen readers:
 * the text names the control.
 *
 * @param {LineIconProps} props - The lines of the icon.
 * @returns {import('react').ReactElement} The icon.
 */
const LineIcon = ({ path = '' }) => (
  <svg
    className="line-icon"
    width={ICON_SIZE}
    height={ICON_SIZE}
    viewBox={ICON_VIEW_BOX}
    aria-hidden="true"
    focusable="false"
  >
    <path d={path} />
  </svg>
);

export default LineIcon;
