// Constants
import { STATE_PANEL_CLASS, STATE_PANEL_TONES } from './constants';

const TONE_LIST = Object.values(STATE_PANEL_TONES);

/**
 * Builds the class of a state panel, which colors its glow, its border and its badge.
 *
 * @param {unknown} tone - One of STATE_PANEL_TONES. Any other value is the amber tone.
 * @returns {string} The root class and the class of the tone.
 * @example
 * buildStatePanelClassName('error'); // 'state-panel state-panel-error'
 * buildStatePanelClassName(); // 'state-panel state-panel-accent'
 */
const buildStatePanelClassName = (tone) => {
  const shownTone = TONE_LIST.includes(tone) ? tone : STATE_PANEL_TONES.ACCENT;

  return `${STATE_PANEL_CLASS} ${STATE_PANEL_CLASS}-${shownTone}`;
};

export { buildStatePanelClassName };
