/** Title and description of the card */
export const CONTROLS_CARD = Object.freeze({
  title: 'Controls',
  description: 'Each control becomes a knob on the page of the plugin.'
});

/** Name of the table of the controls */
export const CONTROLS_TABLE_LABEL = 'Control ports';

/** Headers of the columns of the table; the last one, over the remove buttons, is read only */
export const CONTROLS_COLUMNS = Object.freeze(['#', 'Name', 'Default', 'Min', 'Max']);

/** Header of the column of the remove buttons, for screen readers */
export const REMOVE_COLUMN = 'Remove';

/** Note of a plugin without controls */
export const NO_CONTROLS_TEXT = 'No control yet. A plugin without controls shows no panel on its '
  + 'page.';

/** Visible text of the button that adds a control */
export const ADD_CONTROL_TEXT = 'Add a control';

/** Side of the plus of the add button, in pixels */
export const ADD_ICON_SIZE = 16;
