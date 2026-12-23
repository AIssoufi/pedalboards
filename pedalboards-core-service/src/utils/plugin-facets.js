import {
	MAX_FACET_VALUE_LENGTH, MAX_FACET_VALUES, MAX_PLUGIN_IDS, PLUGIN_FACET_CONDITIONS
} from '../constants.js';
import { InvalidInputError } from '../errors.js';

/**
 * Tells whether a value of a facet parameter can be read: a text of MAX_FACET_VALUE_LENGTH
 * characters at most.
 *
 * @param {unknown} value - One value of the parameter.
 * @returns {boolean} True for a text short enough.
 */
const isFacetValue = value => typeof value === 'string' && value.length <= MAX_FACET_VALUE_LENGTH;

/**
 * Reads the values of a parameter that may repeat. Empty values and repeated ones are left out.
 *
 * @param {Object} params
 * @param {unknown} params.value - Value of the parameter: a string, an array when repeated, or
 * undefined.
 * @param {number} params.maxCount - Most values of the parameter.
 * @returns {string[]} The distinct values, in their order, none when the parameter is missing.
 * @throws {InvalidInputError} When a value is not a text or is too long, or when the parameter
 * repeats more than maxCount times.
 */
const readRepeatedValues = ({ value, maxCount }) => {
	if (value === undefined) {
		return [];
	}
	const values = Array.isArray(value) ? value : [value];
	const isReadable = values.length <= maxCount && values.every(isFacetValue);
	if (!isReadable) {
		throw new InvalidInputError('Invalid facet value');
	}
	return [...new Set(values.filter(text => text !== ''))];
};

/**
 * Reads the values of one facet parameter. Empty values and repeated ones are left out.
 *
 * @param {Object} params
 * @param {string} params.facet - Name of the parameter, a key of PLUGIN_FACET_CONDITIONS.
 * @param {unknown} params.value - Value of the parameter: a string, an array when repeated, or
 * undefined.
 * @returns {string[]} The distinct values, in their order, none when the parameter is missing.
 * @throws {InvalidInputError} When a value is not a text or is too long, or when the parameter
 * repeats more times than MAX_FACET_VALUES allows for this facet.
 * @example
 * parseFacetValues({ facet: 'brand', value: ['MDA', '', 'Guitarix', 'MDA'] }); // ['MDA', 'Guitarix']
 */
export const parseFacetValues = ({ facet, value }) => (
	readRepeatedValues({ value, maxCount: MAX_FACET_VALUES[facet] })
);

/**
 * Reads the ids of a list request, such as `id=abgate&id=mda-ambience`, which keep the plugins of
 * these ids. Empty ids and repeated ones are left out.
 *
 * @param {unknown} value - Value of the `id` parameter: a string, an array when repeated, or
 * undefined.
 * @returns {string[]} The distinct ids, in their order, none when the parameter is missing.
 * @throws {InvalidInputError} When an id is not a text or is longer than MAX_FACET_VALUE_LENGTH
 * characters, or when the parameter repeats more than MAX_PLUGIN_IDS times.
 * @example
 * parsePluginIds(['abgate', '', 'mda-ambience', 'abgate']); // ['abgate', 'mda-ambience']
 */
export const parsePluginIds = value => readRepeatedValues({ value, maxCount: MAX_PLUGIN_IDS });

/**
 * Reads the facet parameters of a list request, such as
 * `brand=MDA&brand=Guitarix&category=Reverb&system=windows`. Each one may repeat: a plugin then
 * matches one of its values. Parameters without a value are left out.
 *
 * @param {Record<string, unknown>} query - Query of the request.
 * @returns {Record<string, string[]>} The values of each facet parameter that has some.
 * @throws {InvalidInputError} When a facet parameter holds a bad value or too many.
 * @example
 * parseFacetFilters({ brand: ['MDA', 'Guitarix'], category: '', page: '2' }); // { brand: ['MDA', 'Guitarix'] }
 */
export const parseFacetFilters = query => Object.keys(PLUGIN_FACET_CONDITIONS).reduce((facets, facet) => {
	const values = parseFacetValues({ facet, value: query[facet] });
	return values.length ? { ...facets, [facet]: values } : facets;
}, {});
