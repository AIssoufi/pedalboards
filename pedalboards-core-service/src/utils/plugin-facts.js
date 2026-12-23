// Reads the published facts of a plugin from the form of the owner or of a member who proposes it:
// where to get it, what it runs on, its price and its licence. An empty field gives null, a fact
// that is not known.
import { PLUGIN_FORMATS, PLUGIN_PRICES, WEB_ADDRESS_PATTERN } from '../constants.js';
import { InvalidInputError } from '../errors.js';
import { isPlainObject, parseJsonField } from './json-field.js';

/**
 * Reads a fact that is a free text, such as the licence.
 *
 * @param {string} value - Value of the field.
 * @returns {string | null} The trimmed text, or null when it is empty.
 */
export const parseOptionalText = value => value.trim() || null;

/**
 * Reads the official page, which the site links to: an `http://` or `https://` address only, since
 * another one, such as `javascript:alert(1)`, would run or lead nowhere.
 *
 * @param {string} value - Value of the field.
 * @returns {string | null} The address as it was typed, trimmed, or null when it is empty.
 * @throws {InvalidInputError} When it is not such an address.
 */
export const parseOfficialUrl = value => {
	const address = parseOptionalText(value);
	if (address === null) {
		return null;
	}
	const isWebAddress = WEB_ADDRESS_PATTERN.test(address) && URL.canParse(address);
	if (!isWebAddress) {
		throw new InvalidInputError('The official page is not an http or https address');
	}
	return address;
};

/**
 * Tells whether the formats given for a system are formats that exist on it.
 *
 * @param {[string, unknown]} entry - Id of the system, and its formats.
 * @returns {boolean} False for an unknown system, a value that is not a list, or another format.
 */
const isKnownSystem = ([system, formats]) => {
	const systemFormats = Object.hasOwn(PLUGIN_FORMATS, system) ? PLUGIN_FORMATS[system] : null;
	return systemFormats !== null && Array.isArray(formats) && formats.every(format => systemFormats.includes(format));
};

/**
 * Reads the systems that a plugin runs on: a JSON object of the formats offered on each system. A
 * system without a format is one whose formats are not known.
 *
 * @param {string} value - Value of the field, such as `{"linux":["lv2"],"macos":[]}`.
 * @returns {Record<string, string[]> | null} The systems and their formats, each once, in the order
 * of PLUGIN_FORMATS, or null when the field gives no system.
 * @throws {InvalidInputError} When the field is not such an object, or names an unknown system or format.
 */
export const parseSystems = value => {
	if (value.trim() === '') {
		return null;
	}
	const systems = parseJsonField(value);
	const isSystemList = isPlainObject(systems) && Object.entries(systems).every(isKnownSystem);
	if (!isSystemList) {
		throw new InvalidInputError('The systems are not known systems with their formats');
	}
	const givenSystems = Object.entries(PLUGIN_FORMATS).filter(([system]) => Object.hasOwn(systems, system));
	if (!givenSystems.length) {
		return null;
	}
	return Object.fromEntries(givenSystems.map(([system, systemFormats]) => [
		system,
		systemFormats.filter(format => systems[system].includes(format))
	]));
};

/**
 * Reads the price: one of PLUGIN_PRICES, never an amount.
 *
 * @param {string} value - Value of the field.
 * @returns {string | null} The price, or null when it is empty.
 * @throws {InvalidInputError} When it is another value.
 */
export const parsePrice = value => {
	const price = parseOptionalText(value);
	const isKnownPrice = price === null || PLUGIN_PRICES.includes(price);
	if (!isKnownPrice) {
		throw new InvalidInputError('Unknown price');
	}
	return price;
};
