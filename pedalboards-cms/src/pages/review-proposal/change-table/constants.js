// Constants
import { OFFICIAL_PAGE_TEXT, SYSTEMS_TERM } from 'pedalboards-frontend/src/constants/plugin-facts';

/** Title of the card, by kind of proposal */
export const TABLE_TITLES = Object.freeze({
  new: 'The proposed plugin',
  update: 'What changes'
});

/** Names of the columns: the field, what the site shows now, and what the proposal holds */
export const COLUMN_NAMES = Object.freeze({
  field: 'Field',
  now: 'Now on the site',
  proposed: 'Proposed'
});

/** Field that holds the address of the official page, which the table opens */
export const OFFICIAL_PAGE_FIELD = 'officialUrl';

/**
 * Fields of a plugin, in the order of the table, with their names. The sentence under the table
 * takes its names from here too.
 */
export const FIELD_LABELS = Object.freeze([
  { field: 'name', label: 'Name' },
  { field: 'label', label: 'Label' },
  { field: 'brand', label: 'Brand' },
  { field: 'version', label: 'Version' },
  { field: 'uri', label: 'LV2 identifier' },
  { field: 'author', label: 'Author' },
  { field: 'categories', label: 'Categories' },
  { field: 'description', label: 'Description' },
  { field: OFFICIAL_PAGE_FIELD, label: OFFICIAL_PAGE_TEXT },
  { field: 'systems', label: SYSTEMS_TERM },
  { field: 'price', label: 'Price' },
  { field: 'licence', label: 'Licence' },
  { field: 'package', label: 'Download name' }
]);

/** Field that holds the controls, which the table compares one by one */
export const CONTROLS_FIELD = 'controlPorts';

/** Value of a field or a control that the plugin does not have */
export const NONE_TEXT = '(none)';

/** Proposed value of a control that the proposal removes */
export const REMOVED_TEXT = 'removed';

/** Start of the proposed value of a control that the proposal adds */
export const NEW_CONTROL_START = 'new: ';

/** What joins the items of a list, such as the categories */
export const LIST_SEPARATOR = ', ';

/** What puts each system, or each part of an author, on its own line */
export const LINE_SEPARATOR = '\n';

/** Start of the sentence that names the fields without a row, by kind of proposal */
export const OTHER_FIELDS_STARTS = Object.freeze({
  new: 'Left empty',
  update: 'Unchanged'
});

/** Words of the count of the rows */
export const COUNT_WORDS = Object.freeze({ one: 'field', many: 'fields' });

/** Text of a proposal that changes no field: only its picture, or nothing it can show */
export const NO_FIELD_TEXT = 'No field changes.';
