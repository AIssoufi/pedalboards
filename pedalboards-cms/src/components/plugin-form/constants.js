/** Control ports that a new plugin starts with, as examples to edit or remove */
export const SAMPLE_CONTROL_PORTS = Object.freeze([
  Object.freeze({ name: 'Blend 1', default: 0.25, min: 0, max: 1 }),
  Object.freeze({ name: 'Blend 2', default: 0.25, min: 0, max: 1 })
]);

/** Values of a control added with the "Add a control" button */
export const NEW_CONTROL_PORT = Object.freeze({ name: '', default: '0', min: '0', max: '1' });

/** Types of the pictures that the API takes */
export const PICTURE_TYPES = Object.freeze(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

/** Largest picture that the API takes: 5 MiB */
export const MAX_PICTURE_BYTES = 5 * 1024 * 1024;

/** Messages of the rules of the form, shown under the field that breaks them */
export const FORM_ERRORS = Object.freeze({
  nameMissing: 'The name is required: it gives the id of the plugin.',
  nameWithoutId: 'Use a letter or a digit in the name: it gives the id of the plugin.',
  brandMissing: 'The brand is required.',
  pictureMissing: 'Add the pedal picture to create the plugin.',
  pictureRefused: 'Use a PNG, JPEG, GIF or WebP picture of 5 MiB at most.',
  portNameMissing: 'Give this control a name.',
  portValuesNotNumbers: 'Default, min and max must be numbers.',
  portMinAboveMax: 'Min must not be greater than max.'
});

/** Name shown in the preview before the plugin has a label or a name */
export const NEW_PLUGIN_NAME = 'New plugin';

/** Words of the preview line for a plugin without a brand or a category */
export const PREVIEW_PLACEHOLDERS = Object.freeze({
  brand: 'No brand yet',
  category: 'No category'
});

/** Status texts of the bar at the bottom of the form */
export const SAVE_STATUS_TEXTS = Object.freeze({
  saving: 'Saving…',
  dirty: 'You have unsaved changes.',
  saved: 'Saved, everything is up to date.',
  required: 'Fields with * are required.'
});

/** Message of an answer that names no plugin after a save */
export const NO_SAVED_PLUGIN_MESSAGE = 'The plugin service gave no plugin back';

/** HTTP status of a create whose name gives the id of an existing plugin */
export const CONFLICT_STATUS = 409;

/** Ids of the fields of the form, which the form focuses when one has a problem */
export const FIELD_IDS = Object.freeze({
  name: 'plugin-name',
  label: 'plugin-label',
  brand: 'plugin-brand',
  version: 'plugin-version',
  uri: 'plugin-uri',
  categories: 'plugin-categories',
  description: 'plugin-description',
  authorName: 'plugin-author',
  authorAvatarUrl: 'plugin-author-avatar',
  officialUrl: 'plugin-official-page',
  licence: 'plugin-licence',
  package: 'plugin-download-name',
  picture: 'plugin-picture'
});

/**
 * Fields of the form that may show a message under them, in the order of the page. The controls come
 * after them, then the picture.
 */
export const CHECKED_FIELDS = Object.freeze([
  'name', 'label', 'brand', 'version', 'uri', 'categories', 'description', 'authorName',
  'authorAvatarUrl', 'officialUrl', 'licence', 'package'
]);

/** Banner of a new plugin whose name gives the id of another, around the id and the link */
export const CONFLICT_TEXTS = Object.freeze({
  title: 'This plugin already exists',
  start: 'The name gives the id',
  middle: ', which another plugin uses. Change the name, or',
  link: 'edit that plugin',
  end: '.'
});

/** Dialog that asks before leaving the form with unsaved changes */
export const LEAVE_DIALOG = Object.freeze({
  title: 'Leave without saving?',
  stay: 'Stay',
  leave: 'Leave'
});

/** Link of the toast after a save */
export const TOAST_ACTION_TEXT = 'Back to the list';

/** Text of the button of an edited plugin that asks before deleting it */
export const DELETE_PLUGIN_TEXT = 'Delete this plugin';
