/**
 * Tones of a ghost pedal: faint beside an empty slot, stronger for the pedal that lost its
 * connection or its page.
 */
export const GHOST_PEDAL_TONES = Object.freeze({
  FAINT: 'faint',
  STRONG: 'strong'
});

/** Number of knobs of a ghost pedal that names none, or a number that is not one. */
export const DEFAULT_KNOB_COUNT = 2;

/** Most knobs that fit side by side at the top of a pedal. */
export const MAX_KNOB_COUNT = 4;

/** Class of the root of a ghost pedal, before its tone. */
export const GHOST_PEDAL_CLASS = 'ghost-pedal';
