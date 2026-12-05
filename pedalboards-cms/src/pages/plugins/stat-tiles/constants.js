// Constants
import { API_STATUS } from '../constants';

/** Names of the tiles */
export const TILE_NAMES = Object.freeze({
  plugins: 'Plugins',
  brands: 'Brands',
  categories: 'Categories',
  api: 'API'
});

/** Text of each state of the API */
export const API_STATUS_TEXTS = Object.freeze({
  [API_STATUS.CHECKING]: 'Checking',
  [API_STATUS.CONNECTED]: 'Connected',
  [API_STATUS.UNREACHABLE]: 'Unreachable'
});

/** Value of a count tile while the API is checked */
export const PENDING_COUNT_TEXT = '…';
