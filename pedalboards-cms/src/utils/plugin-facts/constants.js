// Constants
import { FORMAT_NAMES } from 'pedalboards-frontend/src/utils/plugin-systems/constants';
import { PRICE_TEXTS, SYSTEM_NAMES } from 'pedalboards-frontend/src/constants/plugin-facts';

/** Formats that exist on one system only, under their id, with the id of that system */
const FORMAT_SYSTEMS = new Map([['au', 'macos']]);

/** Id of each system that a plugin can run on, in the order of the site */
export const SYSTEMS = Object.freeze([...SYSTEM_NAMES.keys()]);

/** Ids of the formats that exist on each system, in the order of the site */
export const SYSTEM_FORMATS = new Map(SYSTEMS.map(system => [
  system,
  Object.freeze([...FORMAT_NAMES.keys()].filter(format => {
    const isOnEverySystem = !FORMAT_SYSTEMS.has(format);

    return isOnEverySystem || FORMAT_SYSTEMS.get(format) === system;
  }))
]));

/** Price of a plugin whose price is not known */
export const UNKNOWN_PRICE = '';

/** Prices that the form offers, the unknown one first */
export const PRICES = Object.freeze([UNKNOWN_PRICE, ...PRICE_TEXTS.keys()]);

/** Message of an official page that is not a full web address */
export const OFFICIAL_URL_ERROR = 'Enter a full address that starts with https:// or http://.';
