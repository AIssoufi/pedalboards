// Constants
import { API_STATUS } from '../constants';
import { API_STATUS_TEXTS, PENDING_COUNT_TEXT, TILE_NAMES } from './constants';

// Utils
import { formatCount, readApiStatus } from './utils';

// Style
import './style.scss';

/**
 * @typedef {object} StatTilesProps
 * @property {number} [pluginCount=0] - Number of plugins of the catalogue.
 * @property {number} [brandCount=0] - Number of brands.
 * @property {number} [categoryCount=0] - Number of categories.
 * @property {string} [apiStatus='checking'] - State of the API, one of API_STATUS.
 */

/**
 * Tiles above the plugin list: the number of plugins, of brands and of categories of the
 * catalogue, and whether the API answers, green when it does and red when it cannot be reached.
 * The counts wait while the API is checked.
 *
 * @param {StatTilesProps} props - The counts and the state of the API.
 * @returns {import('react').ReactElement} The tiles.
 */
const StatTiles = ({
  pluginCount = 0, brandCount = 0, categoryCount = 0, apiStatus = API_STATUS.CHECKING
}) => {
  const status = readApiStatus(apiStatus);
  const isChecking = status === API_STATUS.CHECKING;
  const showCount = count => (isChecking ? PENDING_COUNT_TEXT : formatCount(count));
  const tiles = [
    { name: TILE_NAMES.plugins, value: showCount(pluginCount) },
    { name: TILE_NAMES.brands, value: showCount(brandCount) },
    { name: TILE_NAMES.categories, value: showCount(categoryCount) }
  ];

  return (
    <dl className="stat-tiles">
      {tiles.map(({ name, value }) => (
        <div key={name} className="stat-tile">
          <dt>{name}</dt>
          <dd className="stat-tile-count">{value}</dd>
        </div>
      ))}
      <div className="stat-tile">
        <dt>{TILE_NAMES.api}</dt>
        <dd className="stat-tile-api" data-status={status}>
          <span className="stat-tile-led" aria-hidden="true" />
          {API_STATUS_TEXTS[status]}
        </dd>
      </div>
    </dl>
  );
};

export default StatTiles;
