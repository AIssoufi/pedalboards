/** State of a pedal that is on, in its pill. */
export const ON_TEXT = 'ON';

/** State of a bypassed pedal, in its pill. */
export const BYPASS_TEXT = 'BYPASS';

/** Moves of a pedal along the chain, in places. */
export const MOVE_OFFSETS = Object.freeze({
  EARLIER: -1,
  LATER: 1
});

/** Class of the remove button of a slot, which takes the focus once the slot before it leaves. */
export const REMOVE_BUTTON_CLASS = 'chain-slot-remove';

/** Most knobs of the pedal drawn for a plugin without a picture. */
export const MAX_DRAWN_KNOB_COUNT = 4;

/** Box of the icons of the slot buttons, drawn in 24 by 24 as the other line icons. */
export const SLOT_ICON_VIEW_BOX = '0 0 24 24';

/** Side of the icons of the slot buttons, in pixels. */
export const SLOT_ICON_SIZE = 16;

/** Chevron of the button that moves a pedal earlier, towards the guitar. */
export const EARLIER_ICON_PATH = 'M15 6l-6 6 6 6';

/** Chevron of the button that moves a pedal later, towards the amp. */
export const LATER_ICON_PATH = 'M9 6l6 6-6 6';

/** Cross of the button that takes a pedal out of the chain. */
export const REMOVE_ICON_PATH = 'M6 6l12 12M18 6L6 18';
