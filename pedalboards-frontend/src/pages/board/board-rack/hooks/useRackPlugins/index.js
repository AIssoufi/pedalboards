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
 * @property {boolean} hasFailed - Whether the last request failed: false again while another one
 *   runs.
 * @property {() => void} retry - Asks for them again after a failure, and does nothing without one.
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
 * name, which the whole catalogue fits in today. A failed request can be sent again. An answer that
 * comes after the rack left the page is ignored.
 *
 * @returns {RackPlugins} The plugins, whether they load or failed to load, and how to ask again.
 */
const useRackPlugins = () => {
  const [state, setState] = useState(LOADING_STATE);
  // Number of retries, whose change sends the request again
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // False once the rack leaves the page or asks again, so that a late answer is ignored
    let isCurrentRequest = true;

    PedalboardService.findPlugins({ pageSize: RACK_PAGE_SIZE })
      .then((answer) => {
        if (isCurrentRequest) setState({ plugins: toRackPlugins(answer?.data), isLoading: false, hasFailed: false });
      })
      .catch(() => {
        if (isCurrentRequest) setState(FAILED_STATE);
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [attempt]);

  const retry = () => {
    if (!state.hasFailed) return;

    setState(LOADING_STATE);
    setAttempt(count => count + 1);
  };

  return { ...state, retry };
};

export default useRackPlugins;
