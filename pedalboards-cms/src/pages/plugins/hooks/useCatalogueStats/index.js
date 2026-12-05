// Dependencies
import { useEffect, useState } from 'react';

// Services
import { PedalboardService } from '../../../../services';

// Constants
import { API_STATUS, NO_CATALOGUE_STATS } from '../../constants';

// Utils
import { readCatalogueStats } from './utils';

/**
 * @typedef {import('./utils').CatalogueStats & { apiStatus: string }} CatalogueOverview
 */

/**
 * Loads the counts of the catalogue for the tiles of the list: its plugins, brands and
 * categories, and whether the API answers. They load again on each new version of the catalogue,
 * as after a delete; an answer that comes after a newer request, or once the page is left, is
 * ignored.
 *
 * @param {Object} [params]
 * @param {number} [params.version=0] - Number of the changes made to the catalogue.
 * @returns {CatalogueOverview} The counts, all 0 until they load or when the API cannot be reached,
 *   and the state of the API, one of API_STATUS.
 */
const useCatalogueStats = ({ version = 0 } = {}) => {
  const [stats, setStats] = useState(NO_CATALOGUE_STATS);
  const [apiStatus, setApiStatus] = useState(API_STATUS.CHECKING);

  useEffect(() => {
    // False once a newer version is asked for, or the page is left
    let isCurrentRequest = true;

    Promise.all([PedalboardService.countPlugins(), PedalboardService.getFacets()])
      .then(([countAnswer, facetsAnswer]) => {
        if (!isCurrentRequest) return;

        setStats(readCatalogueStats({ countAnswer, facetsAnswer }));
        setApiStatus(API_STATUS.CONNECTED);
      }, () => {
        if (!isCurrentRequest) return;

        setStats(NO_CATALOGUE_STATS);
        setApiStatus(API_STATUS.UNREACHABLE);
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [version]);

  return { ...stats, apiStatus };
};

export default useCatalogueStats;
