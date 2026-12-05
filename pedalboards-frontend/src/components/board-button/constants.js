/**
 * Looks of the button: on a card or in a table, dark on light (light on dark in the dark theme);
 * on the page of a plugin, the amber main action.
 */
export const BOARD_BUTTON_VARIANTS = Object.freeze({
  COMPACT: 'compact',
  PRIMARY: 'primary'
});

/** Text of the compact button while the plugin is not on the board. */
export const ADD_TO_BOARD_TEXT = 'Add to board';

/** Text of the primary button while the plugin is not on the board. */
export const ADD_TO_MY_BOARD_TEXT = 'Add to my pedalboard';

/** Text of the button once the plugin is on the board, which a click takes it out of. */
export const ON_BOARD_TEXT = 'On your board';

/** Joins the text of the button and the title of the plugin in its name. */
export const NAME_SEPARATOR = ', ';
