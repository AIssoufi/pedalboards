// Utils
import { parseOfficialUrl } from 'pedalboards-frontend/src/utils/official-page';

// Constants
import {
  OFFICIAL_URL_ERROR, PRICES, SYSTEM_FORMATS, SYSTEMS, UNKNOWN_PRICE
} from './constants';

/**
 * Choice of a system in the form.
 *
 * @typedef {object} SystemChoice
 * @property {boolean} isChecked - Whether the plugin runs on the system.
 * @property {string[]} formats - Ids of its checked formats, in the order of the site. They stay
 *   when the system is unchecked, so that checking it again gives them back.
 */

/**
 * Choice of each system, under its id.
 *
 * @typedef {Record<string, SystemChoice>} SystemChoices
 */

/**
 * Published facts of a plugin, as the form holds them.
 *
 * @typedef {object} PluginFactValues
 * @property {string} officialUrl - Address of the official page, as typed.
 * @property {SystemChoices} systems - Systems that the plugin runs on, with their formats.
 * @property {string} price - Id of the price, empty when it is not known.
 * @property {string} licence - Licence of the plugin.
 * @property {string} package - Name of the download that holds the plugin with others.
 */

/**
 * Keeps a text, or gives an empty one for any other value.
 *
 * @param {unknown} value - Value to read.
 * @returns {string} The text, or ''.
 */
const toText = value => (typeof value === 'string' ? value : '');

/**
 * Tells whether a value is a price that the form offers.
 *
 * @param {unknown} price - Id of a price.
 * @returns {boolean} True for 'free', 'paid', or the empty text of an unknown price.
 */
export const isPrice = price => PRICES.includes(price);

/**
 * Keeps the formats that exist on a system, each once, in the order of the site.
 *
 * @param {object} params
 * @param {string} params.system - Id of the system.
 * @param {unknown} params.formats - Ids of formats.
 * @returns {string[]} The formats, none for anything other than a list.
 */
const keepSystemFormats = ({ system, formats }) => {
  const givenFormats = Array.isArray(formats) ? formats : [];

  return SYSTEM_FORMATS.get(system).filter(format => givenFormats.includes(format));
};

/**
 * Reads the systems of a plugin as the choices of the form.
 *
 * @param {unknown} [systems] - Formats of each system, as the API gives them.
 * @returns {SystemChoices} The choice of every system, unchecked for one that the plugin lacks.
 * @example
 * toSystemChoices({ linux: ['lv2'] }).linux; // { isChecked: true, formats: ['lv2'] }
 */
export const toSystemChoices = systems => {
  const source = typeof systems === 'object' && systems !== null ? systems : {};

  return Object.fromEntries(SYSTEMS.map(system => [system, {
    isChecked: Object.hasOwn(source, system),
    formats: keepSystemFormats({ system, formats: source[system] })
  }]));
};

/**
 * Checks a system, or unchecks it and keeps its formats aside.
 *
 * @param {object} params
 * @param {SystemChoices} params.choices - Choices of the form.
 * @param {unknown} params.system - Id of the system.
 * @returns {SystemChoices} The new choices, or the same ones for an unknown system.
 */
export const toggleSystem = ({ choices, system }) => {
  if (!SYSTEMS.includes(system)) return choices;

  const choice = choices[system];

  return { ...choices, [system]: { ...choice, isChecked: !choice.isChecked } };
};

/**
 * Checks or unchecks a format of a system.
 *
 * @param {object} params
 * @param {SystemChoices} params.choices - Choices of the form.
 * @param {unknown} params.system - Id of the system.
 * @param {unknown} params.format - Id of the format.
 * @returns {SystemChoices} The new choices, or the same ones for a format that does not exist on
 *   the system, or a system that is not checked.
 */
export const toggleFormat = ({ choices, system, format }) => {
  const isSystemFormat = SYSTEM_FORMATS.get(system)?.includes(format) === true;
  const canChange = isSystemFormat && choices[system].isChecked;
  if (!canChange) return choices;

  const { formats, ...choice } = choices[system];
  const nextFormats = formats.includes(format)
    ? formats.filter(checkedFormat => checkedFormat !== format)
    : [...formats, format];

  return {
    ...choices,
    [system]: { ...choice, formats: keepSystemFormats({ system, formats: nextFormats }) }
  };
};

/**
 * Checks the official page: empty, or a full web address, as the API asks.
 *
 * @param {unknown} officialUrl - Typed address.
 * @returns {string} The message, or an empty text for an accepted address.
 */
export const toOfficialUrlError = officialUrl => {
  const address = toText(officialUrl).trim();
  const isAccepted = address === '' || parseOfficialUrl(address) !== null;

  return isAccepted ? '' : OFFICIAL_URL_ERROR;
};

/**
 * Gives the facts that the form starts with.
 *
 * @param {Object} [plugin] - Plugin to edit, as the API gives it.
 * @returns {PluginFactValues} Its facts, empty for the ones that it lacks.
 */
export const toFactValues = plugin => ({
  officialUrl: toText(plugin?.officialUrl),
  systems: toSystemChoices(plugin?.systems),
  price: isPrice(plugin?.price) ? plugin.price : UNKNOWN_PRICE,
  licence: toText(plugin?.licence),
  package: toText(plugin?.package)
});

/**
 * Writes the checked systems as the API reads them.
 *
 * @param {Partial<SystemChoices>} [choices] - Choices of the form.
 * @returns {string} A JSON object of the formats of each checked system, `{}` without any.
 */
const toSystemsText = choices => JSON.stringify(Object.fromEntries(
  SYSTEMS
    .filter(system => choices?.[system]?.isChecked === true)
    .map(system => [system, keepSystemFormats({ system, formats: choices[system].formats })])
));

/**
 * Gives the fields that save the facts of a plugin. Each fact has its field, an empty one too,
 * since the API keeps the value of a field that is left out.
 *
 * @param {Partial<PluginFactValues>} [values] - Values of the form.
 * @returns {Record<string, string>} The text of each field, under its name in the API.
 * @example
 * toFactFields({ ...toFactValues({ systems: { linux: ['lv2'] } }), licence: ' MIT ' });
 * // { officialUrl: '', systems: '{"linux":["lv2"]}', price: '', licence: 'MIT', package: '' }
 */
export const toFactFields = values => {
  const facts = { ...toFactValues(), ...values };

  return {
    officialUrl: toText(facts.officialUrl).trim(),
    systems: toSystemsText(facts.systems),
    price: isPrice(facts.price) ? facts.price : UNKNOWN_PRICE,
    licence: toText(facts.licence).trim(),
    package: toText(facts.package).trim()
  };
};
