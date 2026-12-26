// Utils
import { isHttpsAddress, toComparableText, toSavedText } from '../../../../../../pedalboards-core-service/src/utils/proposal-text';
import { isTooLong, toLengthError } from '../../../../utils/text-limits';
import {
  addCategories, buildPluginFormData, toFormValues, validatePluginForm
} from '../../../plugin-form/utils';

// Constants
import {
  MAX_PROPOSED_CATEGORIES, MAX_PROPOSED_TEXT_LENGTHS
} from '../../../../../../pedalboards-core-service/src/proposal-limits';
import { CHECKED_FIELDS } from '../../../plugin-form/constants';
import { PROPOSAL_ERRORS } from '../../constants';

/**
 * Tells whether a value is an object of the answer.
 *
 * @param {unknown} value - Value.
 * @returns {boolean} Whether it is a plain object.
 */
const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Checks the categories as the API reads them: without the blank ones nor the repeated ones, their
 * number first, then the length of each.
 *
 * @param {unknown} categories - Categories of the form.
 * @returns {string} The message, or an empty text.
 */
const toCategoriesError = categories => {
  const list = Array.isArray(categories) ? categories : [];
  const saved = addCategories({ categories: [], text: list.join(',') });
  if (saved.length > MAX_PROPOSED_CATEGORIES) return PROPOSAL_ERRORS.tooManyCategories;

  const hasLongCategory = saved.some(value => (
    isTooLong({ value, maxLength: MAX_PROPOSED_TEXT_LENGTHS.category })
  ));

  return hasLongCategory ? PROPOSAL_ERRORS.categoryTooLong : '';
};

/**
 * Checks the address of the picture of the author, which is optional.
 *
 * @param {unknown} address - Typed address.
 * @returns {string} The message, or an empty text.
 */
const toAvatarError = address => {
  const savedAddress = toSavedText(address);
  const isAccepted = savedAddress === '' || isHttpsAddress(savedAddress);

  return isAccepted ? '' : PROPOSAL_ERRORS.avatarNotHttps;
};

/**
 * Checks the controls: the name that is missing, then the one that is too long, then the values.
 *
 * @param {Object} params
 * @param {unknown} params.ports - Controls of the form.
 * @param {string[]} params.portErrors - Messages that the form of the owner gives them.
 * @returns {string[]} The message of each control, in their order.
 */
const toPortErrors = ({ ports, portErrors }) => portErrors.map((portError, index) => {
  const { name } = ports[index];

  return toSavedText(name) === ''
    ? portError
    : toLengthError({ value: name, maxLength: MAX_PROPOSED_TEXT_LENGTHS.controlName }) || portError;
});

/**
 * Checks every rule of the form of a proposal: those of the form of the owner, then those that the
 * API adds to a proposal, so that the member reads which field to fix before anything is sent. A
 * field has one message: the length comes last.
 *
 * @param {Object} [params]
 * @param {Partial<import('../../../plugin-form/utils').PluginFormValues>} [params.values] - Values of
 *   the form.
 * @param {boolean} [params.isNew=false] - Whether the form proposes a new plugin.
 * @returns {import('../../../plugin-form/utils').PluginFormErrors} The message of each field, empty
 *   for a valid one.
 */
export const validateProposalForm = ({ values, isNew = false } = {}) => {
  const ownErrors = validatePluginForm({ values, isNew });
  const formatErrors = {
    ...ownErrors,
    categories: toCategoriesError(values?.categories),
    authorAvatarUrl: toAvatarError(values?.authorAvatarUrl)
  };
  const fieldErrors = CHECKED_FIELDS.map(field => {
    const maxLength = MAX_PROPOSED_TEXT_LENGTHS[field];

    return [field, formatErrors[field] || toLengthError({ value: values?.[field], maxLength })];
  });

  return {
    ...ownErrors,
    ...Object.fromEntries(fieldErrors),
    controlPorts: toPortErrors({
      ports: values?.controlPorts, portErrors: ownErrors.controlPorts
    })
  };
};

/**
 * Gives the fields that the form sends, but the picture, as one text to compare.
 *
 * @param {Object} values - Values of the form.
 * @returns {string} The name and the text to compare of each field.
 */
const toComparableForm = values => {
  const formData = buildPluginFormData({ values: { ...values, picture: null } });

  return JSON.stringify(Array.from(formData, ([field, value]) => [field, toComparableText(value)]));
};

/**
 * Tells whether the form changes something to the plugin of the site: a field once saved, or its
 * picture.
 *
 * @param {Object} [params]
 * @param {Partial<import('../../../plugin-form/utils').PluginFormValues>} [params.values] - Values of
 *   the form.
 * @param {unknown} [params.livePlugin] - Plugin of the site, as the API gives it. Without it, the
 *   form cannot tell, and leaves the answer to the API.
 * @returns {boolean} Whether there is something to send.
 */
export const hasProposedChanges = ({ values, livePlugin } = {}) => {
  const hasPicture = values?.picture instanceof Blob;
  if (hasPicture || !isPlainObject(livePlugin)) return true;

  return toComparableForm(values) !== toComparableForm(toFormValues({ plugin: livePlugin }));
};
