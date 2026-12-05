/** Title of the field */
export const PICTURE_TITLE = 'Pedal picture';

/** Text of the drop zone before a file is chosen, for a new and for an edited plugin */
export const PICTURE_ACTIONS = Object.freeze({
  add: 'Add the pedal picture',
  replace: 'Replace the picture'
});

/** What the drop zone takes */
export const PICTURE_TYPES_TEXT = 'PNG, JPEG, GIF or WebP, 5 MiB at most. Click or drop a file.';

/** Hint under the drop zone: with a chosen file, for a new plugin, for an edited plugin */
export const PICTURE_HINTS = Object.freeze({
  chosen: 'Uploaded when you save.',
  required: 'Required to create the plugin.',
  optional: 'Leave it empty to keep the current picture.'
});

/** Types that the file picker offers */
export const PICTURE_ACCEPT = 'image/png,image/jpeg,image/gif,image/webp';

/** Side of the upload icon, in pixels */
export const UPLOAD_ICON_SIZE = 26;
