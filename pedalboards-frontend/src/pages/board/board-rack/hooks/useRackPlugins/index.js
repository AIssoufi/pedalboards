// Dependencies
import { useEffect, useState } from 'react';

// Services
import { PedalboardService } from '../../../../../services';

// Constants
import { RACK_PAGE_SIZE } from '../../../constants';

// Utils
import { isPluginId } from '../../../../../utils/plugin-id';

/**
 * State of the plugins of the rack.
 *
 * @typedef {Object} RackPlugins
 * @property {Array<Object>} plugins - Plugins of the catalogue, sorted by name.
 * @property {boolean} isLoading - Whether they wait for the answer of the API.
 * @property {boolean} hasFailed - Whether the request failed.
 */

// State of the rack before the answer
const LOADING_STATE = Object.freeze({ plugins: Object.freeze([]), isLoading: true, hasFailed: false });

// State of the rack once its request failed
const FAILED_STATE = Object.freeze({ plugins: Object.freeze([]), isLoading: false, hasFailed: true });

/**
 * Keeps the plugins of an answer of the API that the rack can add: those with an id.
 *
 * @param {unknown} plugins - Plugins of the answer.
 * @returns {Array<Object>} The plugins, in their order.
 */
const toRackPlugins = plugins => (Array.isArray(plugins) ? plugins.filter(plugin => isPluginId(plugin?._id)) : []);

/**
 * Loads the plugins of the rack once: the first RACK_PAGE_SIZE plugins of the catalogue, sorted by
 * name, which the whole catalogue fits in today. An answer that comes after the rack left the page
 * is ignored.
 *
 * @returns {RackPlugins} The plugins, and whether they load or failed to load.
 */
const useRackPlugins = () => {
  const [state, setState] = useState(LOADING_STATE);

  useEffect(() => {
    let isMounted = true;

    PedalboardService.findPlugins({ pageSize: RACK_PAGE_SIZE })
      .then((answer) => {
        if (isMounted) setState({ plugins: toRackPlugins(answer?.data), isLoading: false, hasFailed: false });
      })
      .catch(() => {
        if (isMounted) setState(FAILED_STATE);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return state;
};

export default useRackPlugins;
