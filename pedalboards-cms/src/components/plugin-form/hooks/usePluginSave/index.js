// Dependencies
import { useState } from 'react';

// Services
import { PedalboardService } from '../../../../services';

// Helpers
import { RequestHelper } from '../../../../helpers';

// Constants
import { CONFLICT_STATUS, NO_SAVED_PLUGIN_MESSAGE } from '../../constants';

// Utils
import { buildPluginFormData, toPluginId } from '../../utils';
import { prepareImageUpload } from '../../../../utils/image-copies';

/**
 * @typedef {object} PluginSave
 * @property {boolean} isSaving - Whether a save is under way.
 * @property {string} conflictId - Id that the name of a new plugin gives, when another plugin
 *   has it; empty otherwise.
 * @property {string} errorMessage - Message of the last failed save, empty otherwise.
 * @property {(values: import('../../utils').PluginFormValues) => void} save - Creates or
 *   changes the plugin.
 * @property {() => void} clearFailure - Forgets why the last save failed, the taken id included.
 */

/**
 * Reads the plugin that the API gives back after a save.
 *
 * @param {unknown} response - Answer of the API.
 * @returns {Object|null} The plugin, or null when the answer holds none with an id.
 */
const readSavedPlugin = response => {
  const plugin = response?.data;
  const hasId = typeof plugin?._id === 'string' && plugin._id !== '';

  return hasId ? plugin : null;
};

/**
 * Saves the plugin form: it creates the plugin, or changes the plugin it edits, then gives the
 * plugin that the API saved. A new plugin whose name gives the id of another tells that id. A
 * chosen picture goes with its size and the resized copies that the browser makes of it (decision
 * 0021, #388). The published facts go too, an empty one included, since only the owner saves
 * this way.
 *
 * @param {Object} [params]
 * @param {Object} [params.plugin] - Plugin that the form edits, whose author keeps its other
 *   fields.
 * @param {boolean} [params.isNew=false] - Whether the form creates a plugin.
 * @param {(savedPlugin: Object) => void} [params.onSaved] - Called with the saved plugin.
 * @returns {PluginSave} The state of the save and the function that starts it.
 */
const usePluginSave = ({ plugin, isNew = false, onSaved } = {}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [conflictId, setConflictId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const clearFailure = () => {
    setConflictId('');
    setErrorMessage('');
  };

  const handleFailure = ({ error, values }) => {
    const isConflict = isNew && error?.status === CONFLICT_STATUS;

    setIsSaving(false);
    if (isConflict) {
      setConflictId(toPluginId(values?.name));
      return;
    }
    setErrorMessage(RequestHelper.readErrorMessage(error));
  };

  const sendForm = (formData) => (isNew
    ? PedalboardService.createPlugin(formData)
    : PedalboardService.updatePlugin({ id: plugin?._id, formData }));

  const save = values => {
    setIsSaving(true);
    clearFailure();
    prepareImageUpload(values?.picture).then(({ size, copies }) => (
      sendForm(buildPluginFormData({
        values, author: plugin?.author, imageCopies: copies, imageSize: size
      }))
    )).then(response => {
      const savedPlugin = readSavedPlugin(response);
      if (!savedPlugin) {
        handleFailure({ error: new Error(NO_SAVED_PLUGIN_MESSAGE), values });
        return;
      }

      setIsSaving(false);
      if (typeof onSaved === 'function') onSaved(savedPlugin);
    }, error => handleFailure({ error, values }));
  };

  return {
    isSaving, conflictId, errorMessage, save, clearFailure
  };
};

export default usePluginSave;
