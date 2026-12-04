// Constants
import { ARROW_SIZE, ARROW_VIEW_BOX } from '../constants';

// Style
import './style.scss';

/**
 * Props of {@link Arrow}.
 *
 * @typedef {Object} ArrowProps
 * @property {string} [path=''] - Path of the arrow, in a 24 by 24 box. Nothing renders without one.
 */

/**
 * Arrow of the buttons of the page before and after, drawn as a line of the color of the button.
 * Screen readers skip it: the button carries the name.
 *
 * @param {ArrowProps} props
 */
const Arrow = ({ path = '' }) => {
  if (typeof path !== 'string' || path === '') return null;

  return (
    <svg
      className="pagination-arrow"
      width={ARROW_SIZE}
      height={ARROW_SIZE}
      viewBox={ARROW_VIEW_BOX}
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} />
    </svg>
  );
};

export default Arrow;
