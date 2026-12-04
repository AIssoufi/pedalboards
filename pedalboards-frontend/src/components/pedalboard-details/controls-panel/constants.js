/** Title of the panel. */
export const PANEL_TITLE = 'Controls';

/** Button that puts every control back to its default value. */
export const RESET_TEXT = 'Reset to defaults';

/** Starts the name of a control that the API gives none, followed by its position from 1. */
export const UNNAMED_CONTROL_PREFIX = 'Control';

/** Bounds of a control whose port gives neither its lowest nor its highest value. */
export const DEFAULT_BOUNDS = { min: 0, max: 1 };

/**
 * Rounds the numbers of the API, stored with 32-bit precision (0.10000000149011612 for 0.1), to
 * 4 decimals.
 */
export const PORT_NUMBER_PRECISION = 10000;

/**
 * Widest span of a control whose bounds and default are whole numbers, read as a switch or a
 * selector (Mode, Type, Channel) and moved one by one. A wider one is continuous.
 */
export const MAX_SELECTOR_SPAN = 30;

/** Fewest positions of the slider of a continuous control. */
export const MIN_POSITION_COUNT = 100;

/** Power of ten of the finest step of a slider, 0.01. */
export const FINEST_STEP_EXPONENT = -2;

/** Margin of error when telling whether a value falls on a step. */
export const STEP_TOLERANCE = 1e-6;

/** Formats the bounds and the default of the range text, without thousands separators. */
export const RANGE_NUMBER_FORMAT = new Intl.NumberFormat('en', {
  maximumFractionDigits: 4,
  useGrouping: false
});

/** Custom property of a knob holding how far it is turned, from 0 to 1. */
export const KNOB_TURN_PROPERTY = '--knob-turn';
