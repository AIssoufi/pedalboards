// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toSavedText } from '../../../../pedalboards-core-service/src/utils/proposal-text';
import { toImageSizeFields } from '../../utils/image-copies';
import { toFactFields, toFactValues, toOfficialUrlError } from '../../utils/plugin-facts';

// Constants
import {
  CHECKED_FIELDS,
  FIELD_IDS,
  FORM_ERRORS,
  MAX_PICTURE_BYTES,
  NEW_PLUGIN_NAME,
  PICTURE_TYPES,
  PREVIEW_PLACEHOLDERS,
  SAMPLE_CONTROL_PORTS,
  SAVE_STATUS_TEXTS
} from './constants';

/**
 * @typedef {object} PortValues
 * @property {number} key - Key of the row of the port, which stays when the rows above it go.
 * @property {string} name - Name of the control.
 * @property {string} default - Value of the control when the plugin loads, as typed.
 * @property {string} min - Lowest value, as typed.
 * @property {string} max - Highest value, as typed.
 * @property {Object} extra - Other fields of the port that the API gave, kept as they are.
 */

/**
 * @typedef {object} PluginOwnValues
 * @property {string} name - Name of the plugin, which gives its id.
 * @property {string} label - Short name printed on the pedal.
 * @property {string} brand - Maker of the plugin.
 * @property {string} version - Version of the plugin.
 * @property {string} uri - LV2 identifier of the plugin.
 * @property {string[]} categories - Categories of the plugin.
 * @property {string} description - Text that presents the plugin.
 * @property {string} authorName - Name of the author or of the team.
 * @property {string} authorAvatarUrl - Address of the picture of the author.
 * @property {PortValues[]} controlPorts - Controls of the plugin.
 * @property {File|null} picture - Picture chosen for the pedal, uploaded on save.
 */

/**
 * Values of the form, the published facts of the plugin among them.
 *
 * @typedef {PluginOwnValues & import('../../utils/plugin-facts').PluginFactValues} PluginFormValues
 */

/**
 * Messages of the form, empty for a valid field. The form of the owner checks the name, the brand
 * and the official page only; the form of a proposal checks each field that the API limits.
 *
 * @typedef {object} PluginFormErrors
 * @property {string} name - Message of the name.
 * @property {string} [label] - Message of the label.
 * @property {string} brand - Message of the brand.
 * @property {string} [version] - Message of the version.
 * @property {string} [uri] - Message of the LV2 identifier.
 * @property {string} [categories] - Message of the categories.
 * @property {string} [description] - Message of the description.
 * @property {string} [authorName] - Message of the author.
 * @property {string} [authorAvatarUrl] - Message of the address of the picture of the author.
 * @property {string} officialUrl - Message of the official page.
 * @property {string} [licence] - Message of the licence.
 * @property {string} [package] - Message of the name of the download.
 * @property {string} picture - Message of the picture.
 * @property {string[]} controlPorts - Message of each control, in their order.
 */

/**
 * Keeps a text, or gives an empty one for any other value.
 *
 * @param {unknown} value - Value to read.
 * @returns {string} The text, or ''.
 */
const toText = value => (typeof value === 'string' ? value : '');

/**
 * Tells whether a value is an object with fields, neither null nor a list.
 *
 * @param {unknown} value - Value to read.
 * @returns {boolean} True for an object such as `{ name: 'Drive' }`.
 */
const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Turns the name of a plugin into its id, as the API does: lower case ASCII words joined by
 * dashes.
 *
 * @param {unknown} name - Name of the plugin.
 * @returns {string} The id, or an empty text for a name without a letter or a digit.
 * @example
 * toPluginId('MDA Overdrive'); // 'mda-overdrive'
 * toPluginId('Élan'); // 'elan'
 */
export const toPluginId = name => toText(name)
  .normalize('NFKD')
  .replace(/\p{M}/gu, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

/**
 * Writes a value of a control port as the text of its field.
 *
 * @param {unknown} value - Value given by the API.
 * @returns {string} The number or the text as written, or an empty text for anything else.
 * @example
 * toPortText(0.25); // '0.25'
 */
const toPortText = value => {
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  if (isFiniteNumber) return String(value);

  return toText(value);
};

/**
 * Turns the control ports of a plugin into the rows of the form, each with its own key.
 *
 * @param {Object} [params]
 * @param {unknown} [params.controlPorts] - Ports given by the API.
 * @param {number} [params.firstKey=0] - Key of the first row.
 * @returns {PortValues[]} The rows, with their values as texts; none for anything other than a
 *   list, and none for an entry that is not an object.
 */
export const toPortRows = ({ controlPorts, firstKey = 0 } = {}) => {
  const ports = Array.isArray(controlPorts) ? controlPorts.filter(isPlainObject) : [];

  return ports.map((port, index) => {
    const {
      name, default: defaultValue, min, max, ...extra
    } = port;

    return {
      key: firstKey + index,
      name: toText(name),
      default: toPortText(defaultValue),
      min: toPortText(min),
      max: toPortText(max),
      extra
    };
  });
};

/**
 * Gives the values that the form starts with: those of the plugin, or for a new plugin, empty
 * fields and the two sample controls.
 *
 * @param {Object} [params]
 * @param {unknown} [params.plugin] - Plugin to edit, as the API gives it.
 * @param {boolean} [params.isNew=false] - Whether the form creates a plugin.
 * @returns {PluginFormValues} The values.
 */
export const toFormValues = ({ plugin, isNew = false } = {}) => {
  const source = isPlainObject(plugin) ? plugin : {};
  const author = isPlainObject(source.author) ? source.author : {};
  const categories = Array.isArray(source.categories) ? source.categories : [];

  return {
    name: toText(source.name),
    label: toText(source.label),
    brand: toText(source.brand),
    version: toText(source.version),
    uri: toText(source.uri),
    categories: categories.filter(category => toText(category).trim() !== ''),
    description: toText(source.description),
    authorName: toText(author.name),
    authorAvatarUrl: toText(author.avatarUrl),
    ...toFactValues(source),
    controlPorts: toPortRows({ controlPorts: isNew ? SAMPLE_CONTROL_PORTS : source.controlPorts }),
    picture: null
  };
};

/**
 * Adds the categories of a typed text to the list: the text may hold several, separated by
 * commas. A blank one, or one that the list already holds, whatever its case, is left out.
 *
 * @param {Object} [params]
 * @param {unknown} [params.categories] - Categories of the plugin.
 * @param {unknown} [params.text] - Typed text.
 * @returns {string[]} The new list.
 * @example
 * addCategories({ categories: ['Filter'], text: 'Delay, filter' }); // ['Filter', 'Delay']
 */
export const addCategories = ({ categories, text } = {}) => {
  const list = Array.isArray(categories) ? categories : [];
  const typed = toText(text).split(',').map(category => category.trim()).filter(Boolean);

  return typed.reduce((nextList, category) => {
    const isKnown = nextList.some(known => known.toLowerCase() === category.toLowerCase());

    return isKnown ? nextList : [...nextList, category];
  }, list);
};

/**
 * Tells whether a typed text is a number.
 *
 * @param {unknown} text - Text of a field.
 * @returns {boolean} True for a text such as '0.25' or '-1', false for an empty text.
 */
const isNumberText = text => toText(text).trim() !== '' && Number.isFinite(Number(text));

/**
 * Checks one control port.
 *
 * @param {Partial<PortValues>} [port]
 * @returns {string} The message of the first rule that the port breaks, or an empty text.
 * @example
 * toPortError({ name: 'Drive', default: '2', min: '0', max: '1' });
 * // 'The default must lie between 0 and 1.'
 */
export const toPortError = ({
  name, default: defaultValue, min, max
} = {}) => {
  if (toText(name).trim() === '') return FORM_ERRORS.portNameMissing;

  const areNumbers = [defaultValue, min, max].every(isNumberText);
  if (!areNumbers) return FORM_ERRORS.portValuesNotNumbers;

  const [low, high, value] = [min, max, defaultValue].map(Number);
  if (low > high) return FORM_ERRORS.portMinAboveMax;

  const isInRange = value >= low && value <= high;

  return isInRange ? '' : `The default must lie between ${min.trim()} and ${max.trim()}.`;
};

/**
 * Checks the picture chosen for the pedal.
 *
 * @param {Object} [params]
 * @param {unknown} [params.picture] - Chosen file.
 * @param {boolean} [params.isNew=false] - Whether the form creates a plugin, which needs one.
 * @returns {string} The message, or an empty text for an accepted file, or for no file on an
 *   edit, which keeps the current picture.
 */
export const toPictureError = ({ picture, isNew = false } = {}) => {
  const hasPicture = picture instanceof Blob;
  if (!hasPicture) return isNew ? FORM_ERRORS.pictureMissing : '';

  const isAccepted = PICTURE_TYPES.includes(picture.type) && picture.size <= MAX_PICTURE_BYTES;

  return isAccepted ? '' : FORM_ERRORS.pictureRefused;
};

/**
 * Checks the name of the plugin, which gives its id.
 *
 * @param {unknown} name - Typed name.
 * @returns {string} The message, or an empty text.
 */
const toNameError = name => {
  if (toText(name).trim() === '') return FORM_ERRORS.nameMissing;

  return toPluginId(name) === '' ? FORM_ERRORS.nameWithoutId : '';
};

/**
 * Checks every rule of the form.
 *
 * @param {Object} [params]
 * @param {Partial<PluginFormValues>} [params.values] - Values of the form.
 * @param {boolean} [params.isNew=false] - Whether the form creates a plugin.
 * @returns {PluginFormErrors} The message of each field, empty for a valid one.
 */
export const validatePluginForm = ({ values, isNew = false } = {}) => {
  const {
    name, brand, officialUrl, picture, controlPorts
  } = values || {};
  const ports = Array.isArray(controlPorts) ? controlPorts : [];

  return {
    name: toNameError(name),
    brand: toText(brand).trim() === '' ? FORM_ERRORS.brandMissing : '',
    officialUrl: toOfficialUrlError(officialUrl),
    picture: toPictureError({ picture, isNew }),
    controlPorts: ports.map(toPortError)
  };
};

/**
 * Counts the problems of the form.
 *
 * @param {Partial<PluginFormErrors>} [errors]
 * @returns {number} The number of fields and controls with a message.
 */
export const countProblems = errors => {
  const portMessages = Array.isArray(errors?.controlPorts) ? errors.controlPorts : [];
  const fieldMessages = CHECKED_FIELDS.map(field => errors?.[field]);

  return [...fieldMessages, ...portMessages, errors?.picture].filter(Boolean).length;
};

/**
 * Turns the rows of the controls into the ports that the API saves, their values as numbers and
 * their other fields kept.
 *
 * @param {unknown} rows - Rows of the form.
 * @returns {Object[]} The ports.
 */
export const toControlPorts = rows => {
  const list = Array.isArray(rows) ? rows : [];

  return list.map(({
    name, default: defaultValue, min, max, extra
  }) => ({
    ...(isPlainObject(extra) ? extra : {}),
    name: toText(name).trim(),
    default: Number(defaultValue),
    min: Number(min),
    max: Number(max)
  }));
};

/**
 * Tells whether a value is a copy of the picture that the form may send: a field name and a file.
 *
 * @param {unknown} copy - A copy, from makeImageCopies.
 * @returns {boolean} Whether it is one.
 */
const isImageCopy = copy => isNonBlankText(copy?.field) && copy.file instanceof Blob;

/**
 * Builds the form that the API reads to create or change a plugin.
 *
 * @param {Object} [params]
 * @param {Partial<PluginFormValues>} [params.values] - Values of the form.
 * @param {unknown} [params.author] - Author of the plugin, whose other fields stay.
 * @param {unknown} [params.imageCopies=[]] - Resized copies of the chosen picture, from
 *   prepareImageUpload, sent with it.
 * @param {unknown} [params.imageSize] - Size of the chosen picture in pixels, from
 *   prepareImageUpload, sent with it as `imageWidth` and `imageHeight` (#388).
 * @returns {FormData} The fields, the published facts, an empty one included, the categories
 *   joined by commas, the author and the controls as JSON, and the picture with its copies and its
 *   size when one was chosen.
 */
export const buildPluginFormData = ({
  values, author, imageCopies = [], imageSize
} = {}) => {
  const formValues = toFormValues({ plugin: {} });
  const {
    name, label, brand, version, uri, description, categories, authorName, authorAvatarUrl,
    controlPorts, picture
  } = { ...formValues, ...values };
  const formData = new FormData();
  const textFields = {
    name, label, brand, version, uri, description, ...toFactFields(values)
  };
  const categoryList = Array.isArray(categories) ? categories : [];
  const savedCategories = addCategories({ categories: [], text: categoryList.join(',') });

  Object.entries(textFields).forEach(([field, value]) => {
    formData.append(field, toText(value).trim());
  });
  formData.append('categories', savedCategories.join(', '));
  formData.append('author', JSON.stringify({
    ...(isPlainObject(author) ? author : {}),
    name: toText(authorName).trim(),
    avatarUrl: toText(authorAvatarUrl).trim()
  }));
  formData.append('controlPorts', JSON.stringify(toControlPorts(controlPorts)));
  if (!(picture instanceof Blob)) return formData;

  formData.append('image', picture);
  const copies = Array.isArray(imageCopies) ? imageCopies : [];
  copies.filter(isImageCopy).forEach(({ field, file }) => formData.append(field, file));
  Object.entries(toImageSizeFields(imageSize)).forEach(([field, value]) => formData.append(field, String(value)));

  return formData;
};

/**
 * Builds the form that the API reads to change a plugin, with the changed fields alone: the API
 * keeps the others, so that a save leaves alone what another tab, or an approved proposal, changed
 * since the form was filled (#487). A field changed when the text to send is not the one that the
 * plugin gives, whatever the kind of its line breaks. The categories, the author, the systems and
 * the controls each count as one field.
 *
 * @param {Object} [params]
 * @param {Partial<PluginFormValues>} [params.values] - Values of the form.
 * @param {unknown} [params.plugin] - Plugin that the form was filled with, as the API gave it.
 * @param {unknown} [params.imageCopies] - Resized copies of the chosen picture.
 * @param {unknown} [params.imageSize] - Size of the chosen picture in pixels.
 * @returns {FormData} The changed fields, an emptied one included, and the picture with its copies
 *   and its size when one was chosen; no field at all when nothing changed.
 */
export const buildChangedFormData = ({
  values, plugin, imageCopies, imageSize
} = {}) => {
  const author = plugin?.author;
  const formData = buildPluginFormData({
    values, author, imageCopies, imageSize
  });
  const savedFormData = buildPluginFormData({ values: toFormValues({ plugin }), author });

  savedFormData.forEach((savedValue, field) => {
    const isUnchanged = toSavedText(formData.get(field)) === toSavedText(savedValue);
    if (isUnchanged) formData.delete(field);
  });

  return formData;
};

/**
 * Gives the name that the preview and the messages show: the label, else the name.
 *
 * @param {Partial<PluginFormValues>} [values]
 * @returns {string} The trimmed label or name, or NEW_PLUGIN_NAME.
 */
export const toShownName = ({ label, name } = {}) => (
  toText(label).trim() || toText(name).trim() || NEW_PLUGIN_NAME
);

/**
 * Gives the line under the name of the preview: the brand, the first category and the number of
 * controls.
 *
 * @param {Partial<PluginFormValues>} [values]
 * @returns {string} The line, such as "CAPS, Filter, 8 controls".
 */
export const toPreviewDetails = ({ brand, categories, controlPorts } = {}) => {
  const [category] = Array.isArray(categories) ? categories : [];
  const portCount = Array.isArray(controlPorts) ? controlPorts.length : 0;
  const isOnePort = portCount === 1;

  return [
    toText(brand).trim() || PREVIEW_PLACEHOLDERS.brand,
    toText(category).trim() || PREVIEW_PLACEHOLDERS.category,
    `${portCount} ${isOnePort ? 'control' : 'controls'}`
  ].join(', ');
};

/**
 * Gives the status of the bar at the bottom of the form.
 *
 * @param {Object} [params]
 * @param {number} [params.problemCount=0] - Number of problems of the form.
 * @param {boolean} [params.hasTried=false] - Whether a save was tried, which shows the problems.
 * @param {boolean} [params.isDirty=false] - Whether a field changed since the last save.
 * @param {boolean} [params.isSaving=false] - Whether a save is under way.
 * @param {boolean} [params.isNew=false] - Whether the form creates a plugin.
 * @returns {string} The status.
 */
export const toSaveStatus = ({
  problemCount = 0, hasTried = false, isDirty = false, isSaving = false, isNew = false
} = {}) => {
  const showsProblems = hasTried && problemCount > 0;

  if (isSaving) return SAVE_STATUS_TEXTS.saving;
  if (showsProblems) return `${problemCount} ${problemCount === 1 ? 'problem' : 'problems'} to fix`;
  if (isDirty) return SAVE_STATUS_TEXTS.dirty;

  return isNew ? SAVE_STATUS_TEXTS.required : SAVE_STATUS_TEXTS.saved;
};

/**
 * Gives the message of the toast after a save.
 *
 * @param {Object} [params]
 * @param {string} [params.name] - Name shown for the plugin.
 * @param {boolean} [params.isNew=false] - Whether the plugin was created.
 * @returns {string} "X created" or "Changes to X saved".
 */
export const toSavedMessage = ({ name, isNew = false } = {}) => {
  const shownName = toText(name).trim() || NEW_PLUGIN_NAME;

  return isNew ? `${shownName} created` : `Changes to ${shownName} saved`;
};

/**
 * Gives the id of a field of a control.
 *
 * @param {Object} [params]
 * @param {unknown} [params.key] - Key of the row of the control.
 * @param {string} [params.field='name'] - Field: name, default, min or max.
 * @returns {string} The id, such as "port-3-default".
 */
export const toPortFieldId = ({ key, field = 'name' } = {}) => `port-${key}-${field}`;

/**
 * Picks the field of a control that its problem is about: the name when it has none or when the
 * problem is one that toPortError does not look for, such as a name that is too long, else the first
 * value that is not a number, else the min above the max, else the default.
 *
 * @param {Object} [params]
 * @param {Partial<PortValues>} [params.port] - Values of the control.
 * @param {string} [params.error] - Its problem; the one that toPortError finds without it.
 * @returns {string} The field: name, default, min or max; an empty text for a valid control.
 */
export const toPortProblemField = ({ port = {}, error = toPortError(port) } = {}) => {
  if (error === '') return '';

  const isNameMissing = toText(port.name).trim() === '';
  const isOtherProblem = error !== toPortError(port);
  if (isNameMissing || isOtherProblem) return 'name';

  const notNumberField = ['default', 'min', 'max'].find(field => !isNumberText(port[field]));
  if (notNumberField) return notNumberField;

  return Number(port.min) > Number(port.max) ? 'min' : 'default';
};

/**
 * Gives the id of the first field with a problem, in the order of the page: the fields of the cards,
 * the controls, then the picture.
 *
 * @param {Object} [params]
 * @param {Partial<PluginFormErrors>} [params.errors] - Problems of the form.
 * @param {Partial<PluginFormValues>} [params.values] - Values of the form.
 * @returns {string} The id, or an empty text when no field has a problem.
 */
export const toFirstProblemId = ({ errors, values } = {}) => {
  const firstField = CHECKED_FIELDS.find(field => errors?.[field]);
  if (firstField) return FIELD_IDS[firstField];

  const portErrors = Array.isArray(errors?.controlPorts) ? errors.controlPorts : [];
  const ports = Array.isArray(values?.controlPorts) ? values.controlPorts : [];
  const portIndex = portErrors.findIndex(Boolean);
  const port = ports[portIndex];
  if (port) {
    const field = toPortProblemField({ port, error: portErrors[portIndex] });

    return toPortFieldId({ key: port.key, field });
  }

  return errors?.picture ? FIELD_IDS.picture : '';
};

/**
 * Gives the line of the banner that sums up the problems of the form.
 *
 * @param {unknown} problemCount - Number of problems.
 * @returns {string} The line, such as "2 fields need a fix before saving.", or an empty text
 *   without a problem.
 */
export const toProblemSummary = problemCount => {
  const isCount = Number.isInteger(problemCount) && problemCount > 0;
  if (!isCount) return '';

  return problemCount === 1
    ? '1 field needs a fix before saving.'
    : `${problemCount} fields need a fix before saving.`;
};

/**
 * Picks the problems that the form shows: every one once a save was tried; before, only a refused
 * picture, which the owner just chose.
 *
 * @param {Object} [params]
 * @param {Partial<PluginFormErrors>} [params.errors] - Problems of the form.
 * @param {boolean} [params.hasTried=false] - Whether a save was tried.
 * @param {unknown} [params.picture] - Chosen picture.
 * @returns {PluginFormErrors} The problems to show, empty for the others.
 */
export const toShownErrors = ({ errors, hasTried = false, picture } = {}) => {
  const showsAll = hasTried === true;
  const showsPicture = showsAll || picture instanceof Blob;
  const portErrors = Array.isArray(errors?.controlPorts) ? errors.controlPorts : [];
  const fieldErrors = CHECKED_FIELDS.map(field => [field, showsAll ? toText(errors?.[field]) : '']);

  return {
    ...Object.fromEntries(fieldErrors),
    picture: showsPicture ? toText(errors?.picture) : '',
    controlPorts: showsAll ? portErrors : []
  };
};

/**
 * Gives the line of the dialog that asks before leaving the form.
 *
 * @param {Object} [params]
 * @param {string} [params.name] - Name shown for the plugin.
 * @param {boolean} [params.isNew=false] - Whether the form creates a plugin.
 * @returns {string} What leaving loses.
 */
export const toLeaveDescription = ({ name, isNew = false } = {}) => {
  if (isNew) return 'The plugin is not created yet: what you typed is lost if you leave.';

  return `Your changes to ${toText(name).trim() || NEW_PLUGIN_NAME} are lost if you leave.`;
};
