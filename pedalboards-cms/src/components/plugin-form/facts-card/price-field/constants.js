// Constants
import { PRICE_TEXTS, UNKNOWN_TEXT } from 'pedalboards-frontend/src/constants/plugin-facts';
import { UNKNOWN_PRICE } from '../../../../utils/plugin-facts/constants';

/** Title of the group of the prices */
export const PRICE_TITLE = 'Price';

/** Choices of the group, as on the site: the id of each price and its text */
export const PRICE_CHOICES = Object.freeze([
  Object.freeze([UNKNOWN_PRICE, UNKNOWN_TEXT]),
  ...PRICE_TEXTS
]);
