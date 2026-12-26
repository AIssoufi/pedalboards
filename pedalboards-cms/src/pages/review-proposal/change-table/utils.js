// Constants
import {
  CONTROLS_FIELD,
  COUNT_WORDS,
  FIELD_LABELS,
  LINE_SEPARATOR,
  LIST_SEPARATOR,
  NEW_CONTROL_START,
  NONE_TEXT,
  OTHER_FIELDS_STARTS,
  REMOVED_TEXT
} from './constants';
import { PRICE_TEXTS } from 'pedalboards-frontend/src/constants/plugin-facts';
import { PROPOSAL_KINDS, REVIEW_STATUSES } from '../../../utils/review/constants';

// Utils
import { toComparableText } from '../../../../../pedalboards-core-service/src/utils/proposal-text';
import { toSystemRows } from 'pedalboards-frontend/src/utils/plugin-systems';
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

/**
 * A row of the table of the changes.
 *
 * @typedef {Object} ChangeRow
 * @property {string} key - Key of the row, unique in the table.
 * @property {string} label - Name of the field or of the control.
 * @property {string | null} now - Value on the site, an empty text when it holds none, null for a
 *   new plugin.
 * @property {string} proposed - Proposed value, an empty text when it holds none.
 */

/**
 * Tells whether a value is an object, rather than null, an array or a scalar.
 *
 * @param {unknown} value - Value.
 * @returns {boolean} Whether it is.
 */
const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Writes a plain value as the table shows it.
 *
 * @param {unknown} value - A text, a number or a list of texts.
 * @returns {string} The value, or an empty text when it holds nothing to show.
 * @example
 * formatFieldValue(['Delay', 'Reverb']); // 'Delay, Reverb'
 */
export const formatFieldValue = (value) => {
  if (Array.isArray(value)) {
    return value.filter(isNonBlankText).map(item => item.trim()).join(LIST_SEPARATOR);
  }
  if (Number.isFinite(value)) return String(value);

  return isNonBlankText(value) ? value.trim() : '';
};

/**
 * Writes the author of a plugin: the name, then the address of the picture on its own line.
 *
 * @param {unknown} author - Author, with its `name` and its `avatarUrl`.
 * @returns {string} The author, or an empty text without any of them.
 */
const formatAuthor = author => (
  [author?.name, author?.avatarUrl].filter(isNonBlankText).map(part => part.trim()).join(LINE_SEPARATOR)
);

/**
 * Writes the systems of a plugin, one per line, each with its known formats.
 *
 * @param {unknown} systems - Formats of each system, as the API gives them.
 * @returns {string} The lines, such as `macOS: VST3, AU`, or an empty text without any
 *   known system.
 */
const formatSystems = systems => (
  toSystemRows(systems).map(({ name, formats }) => (formats ? `${name}: ${formats}` : name)).join(LINE_SEPARATOR)
);

/** Writers of the fields that are not plain values */
const FIELD_WRITERS = new Map([
  ['author', formatAuthor],
  ['systems', formatSystems],
  ['price', price => PRICE_TEXTS.get(price) ?? formatFieldValue(price)]
]);

/**
 * Writes a field of a plugin or of a proposal as the table shows it.
 *
 * @param {Object} params
 * @param {string} params.field - Field, such as `systems`.
 * @param {Object | null} [params.source] - Plugin or fields that hold it.
 * @returns {string} Its text, or an empty text when it holds nothing to show.
 * @example
 * formatField({ field: 'systems', source: { systems: { macos: ['au', 'vst3'] } } }); // 'macOS: VST3, AU'
 */
export const formatField = ({ field, source = null }) => {
  const writeValue = FIELD_WRITERS.get(field) ?? formatFieldValue;

  return writeValue(source?.[field]);
};

/**
 * Writes a number of a control as the table shows it.
 *
 * @param {unknown} value - Number.
 * @returns {string} The number, or "(none)" without one.
 */
const formatControlValue = value => formatFieldValue(value) || NONE_TEXT;

/**
 * Writes the range of a control as the table shows it.
 *
 * @param {unknown} control - Control, with its `min`, `max` and `default`.
 * @returns {string} The range, such as `min 1, max 16, default 8`.
 */
export const formatControl = control => (
  `min ${formatControlValue(control?.min)}, max ${formatControlValue(control?.max)}, default ${formatControlValue(control?.default)}`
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
    if (!former) return [{ key, label: toControlLabel(name), now: '', proposed: `${NEW_CONTROL_START}${formatControl(control)}` }];

    const isSame = formatControl(former) === formatControl(control);
    return isSame ? [] : [{ key, label: toControlLabel(name), now: formatControl(former), proposed: formatControl(control) }];
  });
  const removedRows = [...before]
    .filter(([name]) => !after.has(name))
    .map(([name, control]) => ({ key: `control-${name}`, label: toControlLabel(name), now: formatControl(control), proposed: REMOVED_TEXT }));

  return [...changedRows, ...removedRows];
};

/**
 * Reads the fields of a proposal.
 *
 * @param {Object | null} submission - The proposal.
 * @returns {Object} Its fields, none when it holds no object.
 */
const readFields = submission => (isPlainObject(submission?.fields) ? submission.fields : {});

/**
 * Tells whether an update changes a field of the site. Two texts that differ only by their kind of
 * line breaks, or by blanks at the end of their lines, are the same: a proposal sent before the API
 * compared them so may still hold one (#491). Once an update is approved, the site holds its values:
 * each field it gave then counts as changed.
 *
 * @param {Object} params
 * @param {string} params.field - Field.
 * @param {Object} params.submission - The update, with its status and its fields.
 * @param {Object | null} params.plugin - Plugin on the site.
 * @returns {boolean} Whether it does.
 */
const isFieldChanged = ({ field, submission, plugin }) => {
  const fields = readFields(submission);
  if (!Object.hasOwn(fields, field)) return false;
  if (submission.status === REVIEW_STATUSES.approved) return true;

  const now = formatField({ field, source: plugin });
  const proposed = formatField({ field, source: fields });
  return toComparableText(now) !== toComparableText(proposed);
};

/**
 * Builds the rows of an update: each changed field beside its value on the site, then each
 * changed control.
 *
 * @param {Object} params
 * @param {Object} params.submission - The update, with its status and its fields.
 * @param {Object | null} params.plugin - Plugin on the site.
 * @returns {ChangeRow[]} The rows.
 */
const toUpdateRows = ({ submission, plugin }) => {
  const fields = readFields(submission);
  const fieldRows = FIELD_LABELS
    .filter(({ field }) => isFieldChanged({ field, submission, plugin }))
    .map(({ field, label }) => ({
      key: field, label, now: formatField({ field, source: plugin }), proposed: formatField({ field, source: fields })
    }));
  const hasControls = Object.hasOwn(fields, CONTROLS_FIELD);
  const controlRows = hasControls ? toControlChangeRows({ proposed: fields[CONTROLS_FIELD], current: plugin?.[CONTROLS_FIELD] }) : [];

  return [...fieldRows, ...controlRows];
};

/**
 * Tells whether a proposal leaves a field empty.
 *
 * @param {Object} params
 * @param {string} params.field - Field.
 * @param {Object} params.fields - Proposed fields.
 * @returns {boolean} Whether the table has nothing to show for it.
 */
const isFieldEmpty = ({ field, fields }) => formatField({ field, source: fields }) === '';

/**
 * Builds the rows of a new plugin: each field it fills, then each control.
 *
 * @param {Object} fields - Proposed fields.
 * @returns {ChangeRow[]} The rows, without a value on the site.
 */
const toNewPluginRows = (fields) => {
  const fieldRows = FIELD_LABELS
    .filter(({ field }) => !isFieldEmpty({ field, fields }))
    .map(({ field, label }) => ({
      key: field, label, now: null, proposed: formatField({ field, source: fields })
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
  const isUpdate = submission?.kind === PROPOSAL_KINDS.update;

  return isUpdate ? toUpdateRows({ submission, plugin }) : toNewPluginRows(readFields(submission));
};

/**
 * Names the fields that have no row, in the order of the table: the ones that an update leaves as
 * they are, or that a new plugin leaves empty. The controls, compared one by one, are not named.
 *
 * @param {Object} params
 * @param {Object | null} [params.submission] - The proposal, with its kind and its fields.
 * @param {Object | null} [params.plugin] - Its plugin on the site, for an update.
 * @returns {string} The sentence, such as `Unchanged: Name, Brand.`, or an empty text when every
 *   field has its row.
 */
export const toOtherFieldsText = ({ submission = null, plugin = null } = {}) => {
  const fields = readFields(submission);
  const isUpdate = submission?.kind === PROPOSAL_KINDS.update;
  const hasNoRow = ({ field }) => (isUpdate ? !isFieldChanged({ field, submission, plugin }) : isFieldEmpty({ field, fields }));
  const labels = FIELD_LABELS.filter(hasNoRow).map(({ label }) => label);
  if (labels.length === 0) return '';

  const start = isUpdate ? OTHER_FIELDS_STARTS.update : OTHER_FIELDS_STARTS.new;
  return `${start}: ${labels.join(LIST_SEPARATOR)}.`;
};

/**
 * Writes the count of the rows of the table.
 *
 * @param {number} count - Count of the rows.
 * @returns {string} The count, such as `3 fields`.
 */
export const toFieldCountText = count => `${count} ${count === 1 ? COUNT_WORDS.one : COUNT_WORDS.many}`;
