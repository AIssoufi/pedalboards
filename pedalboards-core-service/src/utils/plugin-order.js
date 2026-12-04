import { DEFAULT_PLUGIN_ORDER, PLUGIN_ORDERS } from '../constants.js';
import { InvalidInputError } from '../errors.js';

/**
 * Tells whether a value names one of the orders of the plugin lists, exactly.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} True for a key of PLUGIN_ORDERS, such as `label-desc`.
 */
export const isPluginOrder = value => typeof value === 'string' && Object.hasOwn(PLUGIN_ORDERS, value);

/**
 * Reads the order of a list from the `orderby` parameter.
 *
 * @param {unknown} value - Value of the parameter: a string, an array when repeated, or undefined.
 * @returns {string} A key of PLUGIN_ORDERS: DEFAULT_PLUGIN_ORDER when the parameter is missing or
 * empty.
 * @throws {InvalidInputError} When the parameter names no order, or is repeated.
 * @example
 * parsePluginOrder('brand'); // 'brand'
 * parsePluginOrder(undefined); // 'label'
 */
export const parsePluginOrder = value => {
	const isMissing = value === undefined || value === '';
	if (isMissing) {
		return DEFAULT_PLUGIN_ORDER;
	}
	if (!isPluginOrder(value)) {
		throw new InvalidInputError('Invalid order');
	}
	return value;
};
