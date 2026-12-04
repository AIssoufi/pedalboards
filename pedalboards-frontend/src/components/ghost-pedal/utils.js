// Constants
import {
  DEFAULT_KNOB_COUNT, GHOST_PEDAL_CLASS, GHOST_PEDAL_TONES, MAX_KNOB_COUNT
} from './constants';

const TONE_LIST = Object.values(GHOST_PEDAL_TONES);

/**
 * Reads the number of knobs of a ghost pedal: a whole number from 0 up to MAX_KNOB_COUNT.
 *
 * @param {unknown} value - Number of knobs asked for.
 * @returns {number} The number, capped at MAX_KNOB_COUNT, or DEFAULT_KNOB_COUNT when the value is
 *   not a whole number from 0.
 * @example
 * toKnobCount(3); // 3
 * toKnobCount(9); // 4
 * toKnobCount('3'); // 2
 */
const toKnobCount = (value) => {
  const isCount = Number.isInteger(value) && value >= 0;
  if (!isCount) return DEFAULT_KNOB_COUNT;

  return Math.min(value, MAX_KNOB_COUNT);
};

/**
 * Builds the class of a ghost pedal: its root class, its tone, and the class its parent gives it.
 *
 * @param {Object} [params]
 * @param {unknown} [params.tone] - One of GHOST_PEDAL_TONES. Any other value is the faint tone.
 * @param {unknown} [params.className] - Class given by the parent, which sets the width.
 * @returns {string} The classes, separated by spaces.
 * @example
 * buildGhostPedalClassName({ tone: 'strong', className: 'error-pedal' });
 * // 'ghost-pedal ghost-pedal-strong error-pedal'
 */
const buildGhostPedalClassName = ({ tone, className } = {}) => {
  const shownTone = TONE_LIST.includes(tone) ? tone : GHOST_PEDAL_TONES.FAINT;
  const classes = [GHOST_PEDAL_CLASS, `${GHOST_PEDAL_CLASS}-${shownTone}`];
  const hasParentClass = typeof className === 'string' && className.trim() !== '';

  return (hasParentClass ? [...classes, className.trim()] : classes).join(' ');
};

export { buildGhostPedalClassName, toKnobCount };
