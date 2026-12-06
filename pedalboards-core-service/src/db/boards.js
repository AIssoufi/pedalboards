// Queries of the pedalboards of the members (migrations/0005_create_boards_and_favourites.sql).
// Each one names the member, so that no member reads or changes the boards of another, except the
// read of a public board, which anyone may make by its slug.
import {
	BOARD_SLUG_ALPHABET, BOARD_SLUG_LENGTH, MAX_BOARDS_PER_MEMBER, MAX_OTHER_PUBLIC_BOARDS
} from '../constants.js';
import { DatabaseError, LimitReachedError } from '../errors.js';

/** Columns of a pedalboard that the API gives, in their order */
const BOARD_COLUMNS = 'id, name, pedals, description, isPublic, slug, createdAt, updatedAt';

/** Columns that a change may set, by field of the change */
const CHANGEABLE_COLUMNS = { name: 'name', pedals: 'pedals', description: 'description', isPublic: 'isPublic' };

/**
 * A pedalboard of a member, as the API gives it.
 *
 * @typedef {Object} Board
 * @property {string} id - Random id, such as a UUID.
 * @property {string} name - Name, 1 to 60 characters.
 * @property {Array<{ id: string, isOn: boolean }>} pedals - Chain, in order.
 * @property {string} description - Description, perhaps empty.
 * @property {boolean} isPublic - Whether its page is public.
 * @property {string} slug - Random slug of its public page.
 * @property {string} createdAt - ISO date of its creation.
 * @property {string} updatedAt - ISO date of its last change.
 */

/**
 * Another public pedalboard of the same author, as the page of a public board links it.
 *
 * @typedef {Object} OtherPublicBoard
 * @property {string} slug - Slug of its public page.
 * @property {string} name - Name.
 * @property {number} pedalCount - Number of pedals of its chain.
 */

/**
 * A public pedalboard, as its page shows it to anyone: neither its id nor anything of its author
 * but the display name.
 *
 * @typedef {Object} PublicBoard
 * @property {string} slug - Slug of its page.
 * @property {string} name - Name.
 * @property {string} description - Description, perhaps empty.
 * @property {Array<{ id: string, isOn: boolean }>} pedals - Chain, in order.
 * @property {string} updatedAt - ISO date of its last change.
 * @property {{ name: string }} author - Display name of its author, empty when they set none.
 * @property {OtherPublicBoard[]} otherBoards - Up to MAX_OTHER_PUBLIC_BOARDS other public boards
 *   of the author, the last changed first.
 */

/**
 * Turns a row of the boards table into a pedalboard of the API.
 *
 * @param {Object} row - Row, whose chain is a JSON text and whose visibility is 0 or 1.
 * @returns {Board} The pedalboard.
 */
const toBoard = row => ({
	id: row.id,
	name: row.name,
	pedals: JSON.parse(row.pedals),
	description: row.description,
	isPublic: row.isPublic === 1,
	slug: row.slug,
	createdAt: row.createdAt,
	updatedAt: row.updatedAt
});

/**
 * Turns a value of a change into the value of its column.
 *
 * @param {Object} params
 * @param {string} params.field - Field of the change, such as `pedals`.
 * @param {*} params.value - Its value, already checked.
 * @returns {string|number} The value to store: the chain as JSON, the visibility as 0 or 1.
 */
const toColumnValue = ({ field, value }) => {
	if (field === 'pedals') return JSON.stringify(value);
	if (field === 'isPublic') return value ? 1 : 0;
	return value;
};

/**
 * Gives the key that tells two pedalboards of an import apart: their name and their chain.
 *
 * @param {{ name: string, pedals: string }} row - Name, and chain as stored JSON.
 * @returns {string} The key.
 */
const toImportKey = ({ name, pedals }) => JSON.stringify([name, pedals]);

/**
 * Draws a random slug for the public page of a pedalboard.
 *
 * @returns {string} BOARD_SLUG_LENGTH letters of BOARD_SLUG_ALPHABET, such as `k7mq2x9pa4re`.
 */
export const createBoardSlug = () => {
	const bytes = crypto.getRandomValues(new Uint8Array(BOARD_SLUG_LENGTH));
	return Array.from(bytes, byte => BOARD_SLUG_ALPHABET[byte % BOARD_SLUG_ALPHABET.length]).join('');
};

/**
 * Lists the pedalboards of a member, the last changed first.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @returns {Promise<Board[]>} The pedalboards.
 * @throws {DatabaseError} When D1 fails.
 */
export const listBoards = async ({ db, userId }) => {
	try {
		const { results } = await db.prepare(`SELECT ${BOARD_COLUMNS} FROM boards WHERE userId = ? ORDER BY updatedAt DESC, id`)
			.bind(userId)
			.all();
		return results.map(toBoard);
	} catch (error) {
		throw new DatabaseError('The pedalboards could not be read', { cause: error });
	}
};

/**
 * Adds a pedalboard to the account of a member, unless the account holds MAX_BOARDS_PER_MEMBER.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {{ name: string, pedals: Array<{ id: string, isOn: boolean }>, description: string, isPublic: boolean }} params.board
 *   The pedalboard, already checked.
 * @param {Date} [params.now] - Time of the creation; now by default.
 * @returns {Promise<Board>} The pedalboard, with its id and its slug.
 * @throws {LimitReachedError} When the account holds as many pedalboards as it may.
 * @throws {DatabaseError} When D1 fails.
 */
export const createBoard = async ({ db, userId, board, now = new Date() }) => {
	const date = now.toISOString();
	const row = {
		id: crypto.randomUUID(),
		name: board.name,
		pedals: JSON.stringify(board.pedals),
		description: board.description,
		isPublic: board.isPublic ? 1 : 0,
		slug: createBoardSlug(),
		createdAt: date,
		updatedAt: date
	};
	let changes;
	try {
		({ meta: { changes } } = await db.prepare(`INSERT INTO boards (userId, ${BOARD_COLUMNS})
			SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
			WHERE (SELECT COUNT(*) FROM boards WHERE userId = ?) < ?`)
			.bind(userId, ...Object.values(row), userId, MAX_BOARDS_PER_MEMBER)
			.run());
	} catch (error) {
		throw new DatabaseError('The pedalboard could not be saved', { cause: error });
	}
	if (changes === 0) {
		throw new LimitReachedError(`An account holds ${MAX_BOARDS_PER_MEMBER} pedalboards at most`);
	}
	return toBoard(row);
};

/**
 * Changes a pedalboard of a member.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.id - Id of the pedalboard.
 * @param {Object} params.changes - Fields to change, already checked, as `readBoardChanges` gives them.
 * @param {Date} [params.now] - Time of the change; now by default.
 * @returns {Promise<Board | null>} The pedalboard once changed, or null when the member has none with this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const updateBoard = async ({ db, userId, id, changes, now = new Date() }) => {
	const fields = Object.keys(changes).filter(field => CHANGEABLE_COLUMNS[field]);
	const assignments = fields.map(field => `${CHANGEABLE_COLUMNS[field]} = ?`);
	const values = fields.map(field => toColumnValue({ field, value: changes[field] }));
	try {
		const row = await db.prepare(`UPDATE boards SET ${[...assignments, 'updatedAt = ?'].join(', ')}
			WHERE id = ? AND userId = ?
			RETURNING ${BOARD_COLUMNS}`)
			.bind(...values, now.toISOString(), id, userId)
			.first();
		return row ? toBoard(row) : null;
	} catch (error) {
		throw new DatabaseError('The pedalboard could not be changed', { cause: error });
	}
};

/**
 * Deletes a pedalboard of a member, and its public page with it.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.id - Id of the pedalboard.
 * @returns {Promise<boolean>} Whether the member had a pedalboard with this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const deleteBoard = async ({ db, userId, id }) => {
	try {
		const { meta } = await db.prepare('DELETE FROM boards WHERE id = ? AND userId = ?').bind(id, userId).run();
		return meta.changes > 0;
	} catch (error) {
		throw new DatabaseError('The pedalboard could not be deleted', { cause: error });
	}
};

/**
 * Adds the pedalboards that the browser kept to the account of a member, private, apart from
 * those that the account already holds with the same name and the same chain: importing twice
 * adds nothing twice. The account keeps MAX_BOARDS_PER_MEMBER at most.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {Array<{ name: string, pedals: Array<{ id: string, isOn: boolean }> }>} params.boards
 *   The pedalboards, already checked.
 * @param {Date} [params.now] - Time of the import; now by default.
 * @returns {Promise<number>} The number of pedalboards added.
 * @throws {LimitReachedError} When the account cannot hold the new ones, of which it adds none.
 * @throws {DatabaseError} When D1 fails.
 */
export const importBoards = async ({ db, userId, boards, now = new Date() }) => {
	const date = now.toISOString();
	try {
		const { results: heldRows } = await db.prepare('SELECT name, pedals FROM boards WHERE userId = ?').bind(userId).all();
		const keys = new Set(heldRows.map(toImportKey));
		const rows = [];
		for (const { name, pedals } of boards) {
			const row = { name, pedals: JSON.stringify(pedals) };
			const key = toImportKey(row);
			if (keys.has(key)) continue;
			keys.add(key);
			rows.push(row);
		}
		if (rows.length === 0) return 0;
		if (heldRows.length + rows.length > MAX_BOARDS_PER_MEMBER) {
			throw new LimitReachedError(`An account holds ${MAX_BOARDS_PER_MEMBER} pedalboards at most`);
		}
		// One statement a pedalboard, run in one transaction, which an import sent twice at once
		// cannot double either
		const results = await db.batch(rows.map(({ name, pedals }) => db.prepare(`INSERT INTO boards (userId, ${BOARD_COLUMNS})
			SELECT ?, ?, ?, ?, '', 0, ?, ?, ?
			WHERE NOT EXISTS (SELECT 1 FROM boards WHERE userId = ? AND name = ? AND pedals = ?)`)
			.bind(userId, crypto.randomUUID(), name, pedals, createBoardSlug(), date, date, userId, name, pedals)));
		return results.reduce((added, { meta }) => added + meta.changes, 0);
	} catch (error) {
		if (error instanceof LimitReachedError) throw error;
		throw new DatabaseError('The pedalboards could not be imported', { cause: error });
	}
};

/**
 * Reads a public pedalboard by the slug of its page, with the display name of its author and their
 * other public boards. A private board, a deleted one and the boards of a suspended member read as
 * none alike, so that the answer tells nothing of them.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.slug - Slug of the page, already checked by isBoardSlug.
 * @returns {Promise<PublicBoard|null>} The pedalboard, or null when no public board has this slug.
 * @throws {DatabaseError} When D1 fails.
 */
export const findPublicBoard = async ({ db, slug }) => {
	try {
		const row = await db.prepare(`SELECT boards.id, boards.userId, boards.name, boards.pedals, boards.description,
			boards.updatedAt, users.name AS authorName
			FROM boards JOIN users ON users.id = boards.userId
			WHERE boards.slug = ? AND boards.isPublic = 1 AND users.status = 'active'`)
			.bind(slug)
			.first();
		if (!row) return null;
		const { results } = await db.prepare(`SELECT slug, name, json_array_length(pedals) AS pedalCount FROM boards
			WHERE userId = ? AND isPublic = 1 AND id != ? ORDER BY updatedAt DESC, id LIMIT ?`)
			.bind(row.userId, row.id, MAX_OTHER_PUBLIC_BOARDS)
			.all();
		return {
			slug,
			name: row.name,
			description: row.description,
			pedals: JSON.parse(row.pedals),
			updatedAt: row.updatedAt,
			author: { name: row.authorName ?? '' },
			otherBoards: results.map(({ slug: otherSlug, name, pedalCount }) => ({ slug: otherSlug, name, pedalCount }))
		};
	} catch (error) {
		throw new DatabaseError('The public pedalboard could not be read', { cause: error });
	}
};
