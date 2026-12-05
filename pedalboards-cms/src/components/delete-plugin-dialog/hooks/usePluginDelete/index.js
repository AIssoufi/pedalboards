// Dependencies
import { useState } from 'react';

// Services
import { PedalboardService } from '../../../../services';

// Helpers
import { RequestHelper } from '../../../../helpers';

/**
 * @typedef {object} PluginDelete
 * @property {boolean} isDeleting - Whether the delete is under way.
 * @property {string} errorMessage - Message of the last failed delete, empty otherwise.
 * @property {() => void} deletePlugin - Deletes the plugin; does nothing while a delete runs.
 */

/**
 * Deletes a plugin through the API, then gives it to its callback.
 *
 * @param {Object} [params]
 * @param {Object} [params.plugin] - Plugin to delete, as the API gives it.
 * @param {(plugin: Object) => void} [params.onDeleted] - Called with the plugin once the API
 *   deleted it.
 * @returns {PluginDelete} The state of the delete and the function that starts it.
 */
const usePluginDelete = ({ plugin, onDeleted } = {}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const deletePlugin = () => {
    if (isDeleting) return;

    setIsDeleting(true);
    setErrorMessage('');
    PedalboardService.deletePlugin({ id: plugin?._id }).then(() => {
      setIsDeleting(false);
      if (typeof onDeleted === 'function') onDeleted(plugin);
    }, error => {
      setIsDeleting(false);
      setErrorMessage(RequestHelper.readErrorMessage(error));
    });
  };

  return { isDeleting, errorMessage, deletePlugin };
};

export default usePluginDelete;
