// Checks of the pedalboards and the favourites that the site sends (decision 0017): each function
// returns the value that the database keeps, or throws an InvalidInputError that the API answers
// with a 400.
import {
	BOARD_SLUG_ALPHABET,
	BOARD_SLUG_LENGTH,
	MAX_BOARD_DESCRIPTION_LENGTH,
	MAX_BOARD_NAME_LENGTH,
	MAX_BOARD_PEDALS,
	MAX_FAVOURITES,
	MAX_IMPORTED_BOARDS,
	MAX_PLUGIN_ID_LENGTH
} from '../constants.js';
import { InvalidInputError } from '../errors.js';

/** Control characters, which a name or an id may not hold */
const CONTROL_CHARACTERS = /\p{Cc}/u;

/** Control characters other than the line break, which a description may not hold */
const CONTROL_CHARACTERS_BUT_LINE_BREAK = /(?!\n)\p{Cc}/u;

/** A slug of a public page: BOARD_SLUG_LENGTH letters of BOARD_SLUG_ALPHABET, and nothing else */
const BOARD_SLUG_PATTERN = new RegExp(`^[${BOARD_SLUG_ALPHABET}]{${BOARD_SLUG_LENGTH}}$`);

/** Fields of a pedalboard that a change may hold */
const CHANGEABLE_FIELDS = ['name', 'pedals', 'description', 'isPublic'];

/**
 * Counts the characters of a text as the visitor sees them, an emoji being one.
 *
 * @param {string} text - Text to measure.
 * @returns {number} Its number of characters.
 */
const countCharacters = text => [...text].length;

/**
 * Tells whether a value can be the id of a plugin: a text other than spaces, of 100 characters at
 * most, without control characters, as the site keeps them.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether it is such a text.
 */
export const isPluginId = value => {
	const isText = typeof value === 'string' && value.trim() !== '';
	return isText && value.length <= MAX_PLUGIN_ID_LENGTH && !CONTROL_CHARACTERS.test(value);
};

/**
 * Tells whether a value can be the slug of the public page of a pedalboard, as createBoardSlug
 * draws them, so that no other text reaches the database.
 *
 * @param {unknown} value - Value to check, such as a parameter of the path.
 * @returns {boolean} Whether it is such a slug.
 */
export const isBoardSlug = value => typeof value === 'string' && BOARD_SLUG_PATTERN.test(value);

/**
 * Reads the name of a pedalboard: 1 to 60 characters once its surrounding spaces are removed,
 * without control characters.
 *
 * @param {unknown} value - Name sent by the site.
 * @returns {string} The name.
 * @throws {InvalidInputError} When it is not such a name.
 */
export const readBoardName = value => {
	const name = typeof value === 'string' ? value.trim() : '';
	const length = countCharacters(name);
	const isValidName = length > 0 && length <= MAX_BOARD_NAME_LENGTH && !CONTROL_CHARACTERS.test(name);
	if (!isValidName) {
		throw new InvalidInputError('The name of a pedalboard must hold 1 to 60 characters');
	}
	return name;
};

/**
 * Reads the description of a pedalboard: up to 500 characters once its surrounding spaces are
 * removed, line breaks allowed, empty when missing.
 *
 * @param {unknown} value - Description sent by the site, undefined when it sends none.
 * @returns {string} The description, perhaps empty.
 * @throws {InvalidInputError} When it is not such a text.
 */
export const readBoardDescription = value => {
	if (value === undefined) return '';
	const description = typeof value === 'string' ? value.trim() : null;
	const isValidDescription = description !== null
		&& countCharacters(description) <= MAX_BOARD_DESCRIPTION_LENGTH
		&& !CONTROL_CHARACTERS_BUT_LINE_BREAK.test(description);
	if (!isValidDescription) {
		throw new InvalidInputError('The description of a pedalboard must hold 500 characters at most');
	}
	return description;
};

/**
 * Reads the chain of a pedalboard: up to 100 pedals, each a plugin once, on or bypassed.
 *
 * @param {unknown} value - Chain sent by the site, such as `[{ id: 'abgate', isOn: true }]`.
 * @returns {Array<{ id: string, isOn: boolean }>} The pedals in their order, without other fields.
 * @throws {InvalidInputError} When it is not such a chain.
 */
export const readBoardPedals = value => {
	const isList = Array.isArray(value) && value.length <= MAX_BOARD_PEDALS;
	const pedals = isList ? value : [];
	const isValidChain = isList && pedals.every(pedal => isPluginId(pedal?.id) && typeof pedal.isOn === 'boolean');
	const isEachOnce = isValidChain && new Set(pedals.map(pedal => pedal.id)).size === pedals.length;
	if (!isEachOnce) {
		throw new InvalidInputError('The chain of a pedalboard must hold up to 100 plugins, each once, on or off');
	}
	return pedals.map(({ id, isOn }) => ({ id, isOn }));
};

/**
 * Reads whether the page of a pedalboard is public.
 *
 * @param {unknown} value - Flag sent by the site.
 * @returns {boolean} The flag.
 * @throws {InvalidInputError} When it is not a boolean.
 */
export const readBoardVisibility = value => {
	if (typeof value !== 'boolean') {
		throw new InvalidInputError('The visibility of a pedalboard must be true or false');
	}
	return value;
};

/**
 * Reads a new pedalboard: its name and its chain, and its description and visibility when given,
 * private by default.
 *
 * @param {unknown} body - Parsed JSON body, such as `{ name: 'Funky wah rig', pedals: [] }`.
 * @returns {{ name: string, pedals: Array<{ id: string, isOn: boolean }>, description: string, isPublic: boolean }}
 *   The pedalboard.
 * @throws {InvalidInputError} When a field is missing or invalid.
 */
export const readNewBoard = body => ({
	name: readBoardName(body?.name),
	pedals: readBoardPedals(body?.pedals),
	description: readBoardDescription(body?.description),
	isPublic: body?.isPublic === undefined ? false : readBoardVisibility(body.isPublic)
});

/**
 * Reads the changes of a pedalboard: any of its name, chain, description and visibility, at least
 * one of them. Other fields are left out.
 *
 * @param {unknown} body - Parsed JSON body, such as `{ isPublic: true }`.
 * @returns {Partial<{ name: string, pedals: Array<{ id: string, isOn: boolean }>, description: string, isPublic: boolean }>}
 *   The fields to change.
 * @throws {InvalidInputError} When no field is given, or one is invalid.
 */
export const readBoardChanges = body => {
	const fields = CHANGEABLE_FIELDS.filter(field => body?.[field] !== undefined);
	if (fields.length === 0) {
		throw new InvalidInputError('A change of a pedalboard must hold a name, a chain, a description or a visibility');
	}
	const readers = {
		name: readBoardName,
		pedals: readBoardPedals,
		description: readBoardDescription,
		isPublic: readBoardVisibility
	};
	return Object.fromEntries(fields.map(field => [field, readers[field](body[field])]));
};

/**
 * Reads the pedalboards that the browser kept, to add to the account: 1 to 20, each with a name
 * and a chain, private.
 *
 * @param {unknown} body - Parsed JSON body, such as `{ boards: [{ name: 'Rig', pedals: [] }] }`.
 * @returns {Array<{ name: string, pedals: Array<{ id: string, isOn: boolean }> }>} The pedalboards.
 * @throws {InvalidInputError} When the list or one of its pedalboards is invalid.
 */
export const readImportedBoards = body => {
	const boards = body?.boards;
	const isValidList = Array.isArray(boards) && boards.length > 0 && boards.length <= MAX_IMPORTED_BOARDS;
	if (!isValidList) {
		throw new InvalidInputError('An import must hold 1 to 20 pedalboards');
	}
	return boards.map(board => ({ name: readBoardName(board?.name), pedals: readBoardPedals(board?.pedals) }));
};

/**
 * Reads the favourites that the browser kept, to add to the account: up to 100 ids of plugins,
 * each kept once in their order.
 *
 * @param {unknown} body - Parsed JSON body, such as `{ ids: ['abgate', 'mda-ambience'] }`.
 * @returns {string[]} The ids.
 * @throws {InvalidInputError} When the list or one of its ids is invalid.
 */
export const readFavouriteIds = body => {
	const ids = body?.ids;
	const isValidList = Array.isArray(ids) && ids.length <= MAX_FAVOURITES && ids.every(isPluginId);
	if (!isValidList) {
		throw new InvalidInputError('An import of favourites must hold up to 100 ids of plugins');
	}
	return [...new Set(ids)];
};
