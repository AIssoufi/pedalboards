// Hooks
import usePluginForm from '../../../plugin-form/hooks/usePluginForm';

// Utils
import { hasProposedChanges, validateProposalForm } from './utils';

/**
 * State of the form of a proposal: the one of the plugin form, and whether it has something to send.
 *
 * @typedef {import('../../../plugin-form/hooks/usePluginForm').PluginFormControls & {
 *   hasChanges: boolean
 * }} ProposalFormControls
 */

/**
 * Holds the values of the form of a proposal and checks them with the rules that the API sets to the
 * members, which the form of the owner does not have.
 *
 * @param {Object} [params]
 * @param {Object | null} [params.plugin] - Values the form starts from.
 * @param {Object | null} [params.livePlugin] - Plugin of the site that the proposal changes; none
 *   for a new plugin.
 * @param {boolean} [params.hasHeldPicture=false] - Whether the proposal sent again already holds a
 *   picture, which is a change by itself.
 * @param {boolean} [params.isNew=false] - Whether the form proposes a new plugin for the first time.
 * @returns {ProposalFormControls} The state of the form and the functions that change it.
 */
const useProposalForm = ({
  plugin = null, livePlugin = null, hasHeldPicture = false, isNew = false
} = {}) => {
  const form = usePluginForm({ plugin, isNew, validate: validateProposalForm });
  const hasChanges = hasHeldPicture || hasProposedChanges({ values: form.values, livePlugin });

  return { ...form, hasChanges };
};

export default useProposalForm;
