import { MESSAGES } from './constants.js';

/** Raised when a request carries an invalid parameter: the API answers 400 */
export class InvalidInputError extends Error {
	name = 'InvalidInputError';
}

/** Raised when a D1 query fails: the API answers 503 */
export class DatabaseError extends Error {
	name = 'DatabaseError';
}

/**
 * Raised when a change meets the state of the data, such as a new plugin that takes the id of an
 * existing one: the API answers 409 with its reply
 */
export class ConflictError extends Error {
	name = 'ConflictError';

	/**
	 * @param {string} message - What failed, for the logs.
	 * @param {Object} [options]
	 * @param {string} [options.reply] - Message of the response: by default, that a plugin with this
	 *   name already exists.
	 * @param {unknown} [options.cause] - Error that caused it.
	 */
	constructor(message, { reply = MESSAGES.pluginExists, ...options } = {}) {
		super(message, options);
		this.reply = reply;
	}
}

/** Raised when an account would hold more pedalboards or favourites than it may: the API answers 409 */
export class LimitReachedError extends Error {
	name = 'LimitReachedError';
}
