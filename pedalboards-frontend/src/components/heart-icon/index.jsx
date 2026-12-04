// Constants
import { HEART_PATH, HEART_SIZE, HEART_VIEW_BOX } from './constants';

/**
 * Props of {@link HeartIcon}.
 *
 * @typedef {Object} HeartIconProps
 * @property {string} [className] - Class of the icon, whose style sets its fill and its stroke.
 */

/**
 * Heart of the favourites. Screen readers skip it: the control that shows it names itself.
 *
 * @param {HeartIconProps} props
 */
const HeartIcon = ({ className }) => (
  <svg
    className={className}
    width={HEART_SIZE}
    height={HEART_SIZE}
    viewBox={HEART_VIEW_BOX}
    aria-hidden="true"
    focusable="false"
  >
    <path d={HEART_PATH} />
  </svg>
);

export default HeartIcon;
