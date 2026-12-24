// Dependencies
import { act } from '@testing-library/react';
import { vi } from 'vitest';

// Services
import { PedalboardService } from '../services';

/**
 * Request for plugins that the API has not answered.
 *
 * @typedef {Object} HeldPluginRequest
 * @property {string[]} ids - Ids asked for.
 * @property {() => Promise<void>} answer - Gives the plugins of the catalogue that have these ids.
 * @property {() => Promise<void>} fail - Fails as a cut network does.
 */

/**
 * Makes the API answer each request for plugins by their ids only when the test says so, to look
 * at a page while they load. `vi.restoreAllMocks` ends it.
 *
 * @param {Array<Object>} catalogue - Plugins that the API knows.
 * @returns {HeldPluginRequest[]} The requests sent so far, in their order: the list grows with them.
 * @example
 * const requests = holdPluginRequests([{ _id: 'abgate', label: 'abGate' }]);
 * renderPage();
 * await requests[0].fail();
 */
const holdPluginRequests = (catalogue) => {
  const requests = [];
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockImplementation(ids => new Promise((resolve, reject) => {
    const data = catalogue.filter(({ _id }) => ids.includes(_id));
    requests.push({
      ids,
      answer: () => act(async () => resolve({ data })),
      fail: () => act(async () => reject(new Error('offline')))
    });
  }));
  return requests;
};

export { holdPluginRequests };
