// Constants
import {
  CONTROLS_FIELD,
  COUNT_WORDS,
  FIELD_LABELS,
  LIST_SEPARATOR,
  NEW_CONTROL_START,
  NONE_TEXT,
  REMOVED_TEXT
} from './constants';
import { PROPOSAL_KINDS } from '../../../utils/review/constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

/**
 * A row of the table of the changes.
 *
 * @typedef {Object} ChangeRow
 * @property {string} key - Key of the row, unique in the table.
 * @property {string} label - Name of the field or of the control.
 * @property {string | null} now - Value on the site, null for a new plugin.
 * @property {string} proposed - Proposed value.
 */

/**
 * Tells whether a value is an object, rather than null, an array or a scalar.
 *
 * @param {unknown} value - Value.
 * @returns {boolean} Whether it is.
 */
const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Writes the value of a field as the table shows it.
 *
 * @param {unknown} value - Value of the field: a text, a number or a list of texts.
 * @returns {string} The value, or "(none)" when it holds nothing to show.
 * @example
 * formatFieldValue(['Delay', 'Reverb']); // 'Delay, Reverb'
 */
export const formatFieldValue = (value) => {
  if (Array.isArray(value)) {
    const items = value.filter(isNonBlankText).map(item => item.trim());

    return items.length > 0 ? items.join(LIST_SEPARATOR) : NONE_TEXT;
  }
  if (Number.isFinite(value)) return String(value);

  return isNonBlankText(value) ? value.trim() : NONE_TEXT;
};

/**
 * Writes the range of a control as the table shows it.
 *
 * @param {unknown} control - Control, with its `min`, `max` and `default`.
 * @returns {string} The range, such as `min 1, max 16, default 8`.
 */
export const formatControl = control => (
  `min ${formatFieldValue(control?.min)}, max ${formatFieldValue(control?.max)}, default ${formatFieldValue(control?.default)}`
);

/**
 * Reads the controls of a plugin or of a proposal, by name.
 *
 * @param {unknown} controls - Controls, as the API gives them.
 * @returns {Map<string, Object>} The controls with a name, by their trimmed name.
 */
const toControlMap = (controls) => {
  const list = Array.isArray(controls) ? controls : [];

  return new Map(list.filter(control => isNonBlankText(control?.name)).map(control => [control.name.trim(), control]));
};

/**
 * Names the row of a control.
 *
 * @param {string} name - Name of the control.
 * @returns {string} The name of the row, such as `Control "Bits"`.
 */
const toControlLabel = name => `Control "${name}"`;

/**
 * Compares the proposed controls with the controls on the site: a row for each control that
 * changes, that the proposal adds and that it removes.
 *
 * @param {Object} params
 * @param {unknown} params.proposed - Proposed controls.
 * @param {unknown} params.current - Controls on the site.
 * @returns {ChangeRow[]} The rows, the proposed controls first in their order.
 */
const toControlChangeRows = ({ proposed, current }) => {
  const before = toControlMap(current);
  const after = toControlMap(proposed);
  const changedRows = [...after].flatMap(([name, control]) => {
    const former = before.get(name);
    const key = `control-${name}`;
    if (!former) return [{ key, label: toControlLabel(name), now: NONE_TEXT, proposed: `${NEW_CONTROL_START}${formatControl(control)}` }];

    const isSame = formatControl(former) === formatControl(control);
    return isSame ? [] : [{ key, label: toControlLabel(name), now: formatControl(former), proposed: formatControl(control) }];
  });
  const removedRows = [...before]
    .filter(([name]) => !after.has(name))
    .map(([name, control]) => ({ key: `control-${name}`, label: toControlLabel(name), now: formatControl(control), proposed: REMOVED_TEXT }));

  return [...changedRows, ...removedRows];
};

/**
 * Builds the rows of an update: each changed field beside its value on the site, then each
 * changed control.
 *
 * @param {Object} params
 * @param {Object} params.fields - Changed fields.
 * @param {Object | null} params.plugin - Plugin on the site.
 * @returns {ChangeRow[]} The rows.
 */
const toUpdateRows = ({ fields, plugin }) => {
  const fieldRows = FIELD_LABELS
    .filter(({ field }) => Object.hasOwn(fields, field))
    .map(({ field, label }) => ({
      key: field, label, now: formatFieldValue(plugin?.[field]), proposed: formatFieldValue(fields[field])
    }));
  const hasControls = Object.hasOwn(fields, CONTROLS_FIELD);
  const controlRows = hasControls ? toControlChangeRows({ proposed: fields[CONTROLS_FIELD], current: plugin?.[CONTROLS_FIELD] }) : [];

  return [...fieldRows, ...controlRows];
};

/**
 * Builds the rows of a new plugin: each field it fills, then each control.
 *
 * @param {Object} fields - Proposed fields.
 * @returns {ChangeRow[]} The rows, without a value on the site.
 */
const toNewPluginRows = (fields) => {
  const fieldRows = FIELD_LABELS
    .filter(({ field }) => formatFieldValue(fields[field]) !== NONE_TEXT)
    .map(({ field, label }) => ({
      key: field, label, now: null, proposed: formatFieldValue(fields[field])
    }));
  const controlRows = [...toControlMap(fields[CONTROLS_FIELD])].map(([name, control]) => ({
    key: `control-${name}`, label: toControlLabel(name), now: null, proposed: formatControl(control)
  }));

  return [...fieldRows, ...controlRows];
};

/**
 * Builds the rows of the table of a proposal: what an update changes beside the site, or what a
 * new plugin holds.
 *
 * @param {Object} params
 * @param {Object | null} [params.submission] - The proposal, with its kind and its fields.
 * @param {Object | null} [params.plugin] - Its plugin on the site, for an update.
 * @returns {ChangeRow[]} The rows.
 */
export const toChangeRows = ({ submission = null, plugin = null } = {}) => {
  const fields = isPlainObject(submission?.fields) ? submission.fields : {};
  const isUpdate = submission?.kind === PROPOSAL_KINDS.update;

  return isUpdate ? toUpdateRows({ fields, plugin }) : toNewPluginRows(fields);
};

/**
 * Writes the count of the rows of the table.
 *
 * @param {number} count - Count of the rows.
 * @returns {string} The count, such as `3 fields`.
 */
export const toFieldCountText = count => `${count} ${count === 1 ? COUNT_WORDS.one : COUNT_WORDS.many}`;
