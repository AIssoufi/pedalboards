// Constants
import { PICTURE_ACTIONS, PICTURE_HINTS } from './constants';

/**
 * Tells whether a value is a chosen file.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether the value is a file with a name.
 */
const isNamedFile = value => value instanceof Blob && typeof value.name === 'string';

/**
 * Gives the text of the drop zone: the name of the chosen file, else what choosing one does.
 *
 * @param {Object} [params]
 * @param {unknown} [params.picture] - Chosen file.
 * @param {boolean} [params.isNew=false] - Whether the form creates a plugin.
 * @returns {string} The name of the file, "Add the pedal picture" or "Replace the picture".
 */
export const toPictureAction = ({ picture, isNew = false } = {}) => {
  if (isNamedFile(picture) && picture.name !== '') return picture.name;

  return isNew ? PICTURE_ACTIONS.add : PICTURE_ACTIONS.replace;
};

/**
 * Gives the hint under the drop zone.
 *
 * @param {Object} [params]
 * @param {unknown} [params.picture] - Chosen file.
 * @param {boolean} [params.isNew=false] - Whether the form creates a plugin.
 * @returns {string} When the file is sent, or whether one is required.
 */
export const toPictureHint = ({ picture, isNew = false } = {}) => {
  if (picture instanceof Blob) return PICTURE_HINTS.chosen;

  return isNew ? PICTURE_HINTS.required : PICTURE_HINTS.optional;
};

/**
 * Reads the first file of a list of files, such as the one of an input or of a drop.
 *
 * @param {unknown} files - List of files.
 * @returns {File|null} The first file, or null without one.
 */
export const readFirstFile = files => {
  const [file] = files && typeof files.length === 'number' ? Array.from(files) : [];

  return file instanceof Blob ? file : null;
};
