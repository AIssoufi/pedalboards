// Constants
import {
  LOGO_MARK_DEFAULT_SIZE,
  LOGO_MARK_KNOB,
  LOGO_MARK_KNOB_FACE,
  LOGO_MARK_POINTER,
  LOGO_MARK_STEM,
  LOGO_MARK_VIEW_BOX
} from './constants';

// Utils
import { getBaselineOffset, toMarkSize } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link LogoMark}.
 *
 * @typedef {Object} LogoMarkProps
 * @property {number} [size] - Side of the mark, in pixels; the default one when it is not a
 *   positive number. @default 28
 */

/**
 * Mark of the logo: a lowercase p whose bowl is a pedal knob, turned up, in the accent of the
 * theme, the knob face in the ink used on the accent. In a line of text, the text after it sits on
 * the bottom of its knob, as the name does in the logo. Screen readers skip it: the name beside it
 * names the site.
 *
 * @param {LogoMarkProps} props
 */
const LogoMark = ({ size = LOGO_MARK_DEFAULT_SIZE }) => {
  const side = toMarkSize(size);

  return (
    <svg
      className="logo-mark"
      width={side}
      height={side}
      viewBox={LOGO_MARK_VIEW_BOX}
      aria-hidden="true"
      focusable="false"
      style={{ verticalAlign: getBaselineOffset(side) }}
    >
      <rect className="logo-mark-ink" {...LOGO_MARK_STEM} />
      <circle className="logo-mark-ink" {...LOGO_MARK_KNOB} />
      <circle className="logo-mark-face" {...LOGO_MARK_KNOB_FACE} />
      <path
        className="logo-mark-pointer"
        d={LOGO_MARK_POINTER.d}
        strokeWidth={LOGO_MARK_POINTER.strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
};

export default LogoMark;
