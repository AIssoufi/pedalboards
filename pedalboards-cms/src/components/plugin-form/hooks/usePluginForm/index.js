// Dependencies
import { useReducer } from 'react';

// Utils
import { countProblems, validatePluginForm } from '../../utils';
import { FORM_ACTIONS, pluginFormReducer, toInitialFormState } from './utils';

/**
 * @typedef {object} PluginFormControls
 * @property {import('../../utils').PluginFormValues} values - Values of the form.
 * @property {boolean} isDirty - Whether a field changed since the form was filled or saved.
 * @property {boolean} hasTried - Whether a save was tried: the problems then show, live.
 * @property {import('../../utils').PluginFormErrors} errors - Message of each field.
 * @property {number} problemCount - Number of problems of the form.
 * @property {(params: { field: string, value: string|File|null }) => void} setField - Changes a
 *   field.
 * @property {(text: string) => void} addCategories - Adds the categories of a typed text.
 * @property {(category: string) => void} removeCategory - Removes a category.
 * @property {(system: string) => void} toggleSystem - Checks or unchecks a system that the plugin
 *   runs on.
 * @property {(params: { system: string, format: string }) => void} toggleFormat - Checks or
 *   unchecks a format of a system.
 * @property {() => void} addPort - Adds an empty control at the end.
 * @property {(params: { key: number, field: string, value: string }) => void} setPort - Changes
 *   a field of a control.
 * @property {(key: number) => void} removePort - Removes a control.
 * @property {() => void} markTried - Shows the problems, after a save was tried.
 * @property {(plugin: Object) => void} reset - Fills the form again with a saved plugin.
 */

/**
 * Holds the values of the plugin form, whether they changed, and their problems.
 *
 * @param {Object} [params]
 * @param {Object} [params.plugin] - Plugin to edit.
 * @param {boolean} [params.isNew=false] - Whether the form creates a plugin.
 * @param {typeof validatePluginForm} [params.validate=validatePluginForm] - Rules of the form: those
 *   of the owner by default. The form of a proposal gives its own, which are stricter.
 * @returns {PluginFormControls} The state of the form and the functions that change it.
 */
const usePluginForm = ({ plugin, isNew = false, validate = validatePluginForm } = {}) => {
  const [state, dispatch] = useReducer(
    pluginFormReducer,
    { plugin, isNew },
    toInitialFormState
  );
  const errors = validate({ values: state.values, isNew });

  return {
    values: state.values,
    isDirty: state.isDirty,
    hasTried: state.hasTried,
    errors,
    problemCount: countProblems(errors),
    setField: ({ field, value }) => dispatch({ type: FORM_ACTIONS.setField, field, value }),
    addCategories: text => dispatch({ type: FORM_ACTIONS.addCategories, text }),
    removeCategory: category => dispatch({ type: FORM_ACTIONS.removeCategory, category }),
    toggleSystem: system => dispatch({ type: FORM_ACTIONS.toggleSystem, system }),
    toggleFormat: ({ system, format }) => dispatch({
      type: FORM_ACTIONS.toggleFormat, system, format
    }),
    addPort: () => dispatch({ type: FORM_ACTIONS.addPort }),
    setPort: ({ key, field, value }) => dispatch({
      type: FORM_ACTIONS.setPort, key, field, value
    }),
    removePort: key => dispatch({ type: FORM_ACTIONS.removePort, key }),
    markTried: () => dispatch({ type: FORM_ACTIONS.markTried }),
    reset: savedPlugin => dispatch({ type: FORM_ACTIONS.reset, plugin: savedPlugin })
  };
};

export default usePluginForm;
