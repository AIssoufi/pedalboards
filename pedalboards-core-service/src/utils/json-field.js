// Reads the JSON values that the plugin forms send as text.
import { InvalidInputError } from '../errors.js';

/**
 * Parses a JSON field of a form.
 *
 * @param {string} value - Value of the field.
 * @returns {unknown} The parsed value.
 * @throws {InvalidInputError} When the field is not valid JSON.
 */
export const parseJsonField = value => {
	try {
		return JSON.parse(value);
	} catch {
		throw new InvalidInputError('Invalid JSON field');
	}
};

/**
 * Tells whether a value is an object with fields, neither null nor an array.
 *
 * @param {unknown} value - Parsed JSON value.
 * @returns {boolean} True for an object such as `{ "name": "MDA" }`.
 */
export const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);
