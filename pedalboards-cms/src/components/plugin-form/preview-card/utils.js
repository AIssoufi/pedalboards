// Constants
import { KNOB_RANGE } from './constants';

/**
 * Gives the number of knobs of the drawn pedal: one for each control, from one to four.
 *
 * @param {unknown} controlPorts - Controls of the plugin.
 * @returns {number} The number of knobs.
 */
export const toKnobCount = controlPorts => {
  const portCount = Array.isArray(controlPorts) ? controlPorts.length : 0;

  return Math.max(KNOB_RANGE.min, Math.min(KNOB_RANGE.max, portCount));
};
