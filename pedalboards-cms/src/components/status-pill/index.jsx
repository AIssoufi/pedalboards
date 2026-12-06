// Constants
import { PILL_TONES } from './constants';

// Style
import './style.scss';

/**
 * Props of StatusPill.
 *
 * @typedef {Object} StatusPillProps
 * @property {string} [label=''] - Visible status, such as "Pending".
 * @property {string} [tone='neutral'] - One of PILL_TONES; any other value shows as neutral.
 */

/**
 * Pill that tells where something stands, such as a proposal or a member: a dot and a word, in
 * the color of its tone.
 *
 * @param {StatusPillProps} props
 * @returns {import('react').ReactElement | null} The pill, or nothing without a label.
 */
const StatusPill = ({ label = '', tone = PILL_TONES.neutral }) => {
  if (typeof label !== 'string' || label.trim() === '') return null;

  const knownTone = Object.values(PILL_TONES).includes(tone) ? tone : PILL_TONES.neutral;

  return (
    <span className="status-pill" data-tone={knownTone}>
      <span className="status-pill-dot" aria-hidden="true" />
      {label}
    </span>
  );
};

export default StatusPill;
