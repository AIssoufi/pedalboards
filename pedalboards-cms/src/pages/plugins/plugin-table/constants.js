/** Caption of the table, which screen readers read */
export const TABLE_CAPTION = 'Plugins';

/** Headers of the columns, in their order, each with the class that sets its width */
export const TABLE_COLUMNS = Object.freeze([
  { name: 'Pedal', className: 'plugin-table-pedal' },
  { name: 'Name', className: 'plugin-table-name' },
  { name: 'Brand', className: 'plugin-table-brand' },
  { name: 'Categories', className: 'plugin-table-categories' },
  { name: 'Actions', className: 'plugin-table-actions' }
]);

/** Skeleton rows that hold the place of the plugins while a page without rows loads */
export const SKELETON_ROW_COUNT = 5;

/** Keys of the skeleton rows */
export const SKELETON_ROW_KEYS = Object.freeze(
  Array.from({ length: SKELETON_ROW_COUNT }, (_value, index) => `skeleton-${index}`)
);
