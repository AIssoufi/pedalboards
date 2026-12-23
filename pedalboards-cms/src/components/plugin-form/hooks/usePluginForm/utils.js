// Constants
import { NEW_CONTROL_PORT } from '../../constants';

// Utils
import { isPrice, toggleFormat, toggleSystem } from '../../../../utils/plugin-facts';
import { addCategories, toFormValues } from '../../utils';

/**
 * @typedef {object} PluginFormState
 * @property {import('../../utils').PluginFormValues} values - Values of the form.
 * @property {boolean} isDirty - Whether a field changed since the form was filled or saved.
 * @property {boolean} hasTried - Whether a save was tried, after which the problems show, live.
 * @property {number} nextPortKey - Key of the next control added.
 */

/** Kinds of the changes that the form state takes */
export const FORM_ACTIONS = Object.freeze({
  setField: 'setField',
  addCategories: 'addCategories',
  removeCategory: 'removeCategory',
  toggleSystem: 'toggleSystem',
  toggleFormat: 'toggleFormat',
  addPort: 'addPort',
  setPort: 'setPort',
  removePort: 'removePort',
  markTried: 'markTried',
  reset: 'reset'
});

/** Fields of the form that take a text */
const TEXT_FIELDS = Object.freeze([
  'name', 'label', 'brand', 'version', 'uri', 'description', 'authorName', 'authorAvatarUrl',
  'officialUrl', 'licence', 'package'
]);

/** Fields of a control that take a text */
const PORT_FIELDS = Object.freeze(['name', 'default', 'min', 'max']);

/**
 * Gives the state of a form filled with a plugin, or empty for a new one.
 *
 * @param {Object} [params]
 * @param {unknown} [params.plugin] - Plugin to edit.
 * @param {boolean} [params.isNew=false] - Whether the form creates a plugin.
 * @returns {PluginFormState} The state, unchanged and not tried.
 */
export const toInitialFormState = ({ plugin, isNew = false } = {}) => {
  const values = toFormValues({ plugin, isNew });

  return {
    values, isDirty: false, hasTried: false, nextPortKey: values.controlPorts.length
  };
};

/**
 * Gives the state after a change of the values, which makes the form dirty.
 *
 * @param {Object} params
 * @param {PluginFormState} params.state - State before the change.
 * @param {Partial<import('../../utils').PluginFormValues>} params.changes - Changed values.
 * @returns {PluginFormState} The new state.
 */
const changeValues = ({ state, changes }) => ({
  ...state, values: { ...state.values, ...changes }, isDirty: true
});

/**
 * Tells whether a field of the form takes a value.
 *
 * @param {Object} params
 * @param {unknown} params.field - Name of the field.
 * @param {unknown} params.value - New value.
 * @returns {boolean} True for a text in a text field, a file or null as the picture, and one of
 *   the offered prices.
 */
const takesValue = ({ field, value }) => {
  if (TEXT_FIELDS.includes(field)) return typeof value === 'string';
  if (field === 'picture') return value === null || value instanceof Blob;

  return field === 'price' && isPrice(value);
};

/**
 * Gives the state after a change of the systems, or the same state when nothing changed.
 *
 * @param {Object} params
 * @param {PluginFormState} params.state - State before the change.
 * @param {import('../../../../utils/plugin-facts').SystemChoices} params.systems - New choices.
 * @returns {PluginFormState} The new state.
 */
const changeSystems = ({ state, systems }) => (
  systems === state.values.systems ? state : changeValues({ state, changes: { systems } })
);

/**
 * Changes the state of the plugin form. An action it does not know, or with a value of the wrong
 * type, leaves the state as it is.
 *
 * @param {PluginFormState} state - Current state.
 * @param {{ type: string, [key: string]: unknown }} action - Change to make.
 * @returns {PluginFormState} The new state.
 */
export const pluginFormReducer = (state, action) => {
  const { type, ...payload } = action || {};
  const { values } = state;

  switch (type) {
    case FORM_ACTIONS.setField: {
      const { field, value } = payload;

      return takesValue({ field, value })
        ? changeValues({ state, changes: { [field]: value } })
        : state;
    }
    case FORM_ACTIONS.addCategories: {
      const categories = addCategories({ categories: values.categories, text: payload.text });
      if (categories.length === values.categories.length) return state;

      return changeValues({ state, changes: { categories } });
    }
    case FORM_ACTIONS.removeCategory: {
      const categories = values.categories.filter(category => category !== payload.category);
      if (categories.length === values.categories.length) return state;

      return changeValues({ state, changes: { categories } });
    }
    case FORM_ACTIONS.toggleSystem: {
      const systems = toggleSystem({ choices: values.systems, system: payload.system });

      return changeSystems({ state, systems });
    }
    case FORM_ACTIONS.toggleFormat: {
      const { system, format } = payload;

      return changeSystems({
        state, systems: toggleFormat({ choices: values.systems, system, format })
      });
    }
    case FORM_ACTIONS.addPort: {
      const port = { ...NEW_CONTROL_PORT, key: state.nextPortKey, extra: {} };

      return {
        ...changeValues({ state, changes: { controlPorts: [...values.controlPorts, port] } }),
        nextPortKey: state.nextPortKey + 1
      };
    }
    case FORM_ACTIONS.setPort: {
      const isPortChange = PORT_FIELDS.includes(payload.field) && typeof payload.value === 'string';
      if (!isPortChange) return state;

      const controlPorts = values.controlPorts.map(port => (
        port.key === payload.key ? { ...port, [payload.field]: payload.value } : port
      ));

      return changeValues({ state, changes: { controlPorts } });
    }
    case FORM_ACTIONS.removePort: {
      const controlPorts = values.controlPorts.filter(port => port.key !== payload.key);
      if (controlPorts.length === values.controlPorts.length) return state;

      return changeValues({ state, changes: { controlPorts } });
    }
    case FORM_ACTIONS.markTried:
      return { ...state, hasTried: true };
    case FORM_ACTIONS.reset:
      return toInitialFormState({ plugin: payload.plugin });
    default:
      return state;
  }
};
