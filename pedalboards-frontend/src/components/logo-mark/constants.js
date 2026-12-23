/**
 * Shapes of the mark of the logo, drawn from `mark.svg` of the design system: a lowercase p whose
 * bowl is a pedal knob, turned up. Every value is in the units of its 64 by 64 box.
 */

/** Side of the box the mark is drawn in. */
export const LOGO_MARK_BOX_SIDE = 64;

/** Box of the mark, whose side space keeps a text that follows it at the right distance. */
export const LOGO_MARK_VIEW_BOX = `0 0 ${LOGO_MARK_BOX_SIDE} ${LOGO_MARK_BOX_SIDE}`;

/** Side of the mark, in pixels, by default: its size in the header of the site. */
export const LOGO_MARK_DEFAULT_SIZE = 28;

/** Stem of the p, which drops below the knob as the descender of the letter. */
export const LOGO_MARK_STEM = Object.freeze({
  x: 13, y: 9, width: 10, height: 48, rx: 5
});

/** Knob that draws the bowl of the p. */
export const LOGO_MARK_KNOB = Object.freeze({ cx: 35, cy: 27, r: 17 });

/** Face of the knob, of the ink used on the accent. */
export const LOGO_MARK_KNOB_FACE = Object.freeze({ cx: 35, cy: 27, r: 8.5 });

/** Pointer of the knob, from its center, up and to the right. */
export const LOGO_MARK_POINTER = Object.freeze({ d: 'M35 27L38.21 22.41', strokeWidth: 3.4 });

/** Bottom of the knob, on which the name sits in the logo: y 44 of the box. */
export const LOGO_MARK_KNOB_BOTTOM = LOGO_MARK_KNOB.cy + LOGO_MARK_KNOB.r;
