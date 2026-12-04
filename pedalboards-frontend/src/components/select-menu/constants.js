/** Keys that move the active option of an open menu. */
export const MOVE_KEYS = Object.freeze({
  NEXT: 'ArrowDown',
  PREVIOUS: 'ArrowUp',
  FIRST: 'Home',
  LAST: 'End'
});

/** Keys of the trigger that open the menu, besides Enter and Space, which click it. */
export const OPEN_KEYS = Object.freeze([MOVE_KEYS.NEXT, MOVE_KEYS.PREVIOUS]);

/** Key that closes the menu and gives the focus back to the trigger. */
export const ESCAPE_KEY = 'Escape';

/** Key that closes the menu and moves the focus on from the trigger. */
export const TAB_KEY = 'Tab';

/** Looks of the trigger: on the control background inside a field, or on the surface alone. */
export const SELECT_MENU_VARIANTS = Object.freeze({
  CONTROL: 'control',
  SURFACE: 'surface'
});

/** Side of the chevron of the trigger, in pixels. */
export const CHEVRON_SIZE = 14;

/** Side of the check of the selected option, in pixels. */
export const CHECK_SIZE = 16;

/** Box of the icons, drawn in 24 by 24 as the other line icons of the design. */
export const ICON_VIEW_BOX = '0 0 24 24';

/** Chevron of the trigger, pointing down while the menu is closed. */
export const CHEVRON_PATH = 'm6 9 6 6 6-6';

/** Check of the selected option. */
export const CHECK_PATH = 'M5 12.5l4.5 4.5L19 7.5';
