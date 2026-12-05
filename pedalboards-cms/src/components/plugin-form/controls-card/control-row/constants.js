/** Fields of a control, in the order of their columns, with the name that their inputs read */
export const PORT_COLUMNS = Object.freeze([
  { field: 'name', name: 'Name', isNumber: false },
  { field: 'default', name: 'Default', isNumber: true },
  { field: 'min', name: 'Min', isNumber: true },
  { field: 'max', name: 'Max', isNumber: true }
]);

/** Number of columns of the table, which the problem of a row spans */
export const COLUMN_COUNT = 6;

/** Side of the bin of the remove button, in pixels */
export const REMOVE_ICON_SIZE = 15;
