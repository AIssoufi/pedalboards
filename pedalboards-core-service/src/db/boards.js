// Queries of the pedalboards of the members (migrations/0005_create_boards_and_favourites.sql and
// 0008_hide_boards.sql). Each one names the member, so that no member reads or changes the boards
// of another, except the read of a public board, which anyone may make by its slug, and the
// owner's read, list and hiding of them.
import {
	BOARD_SLUG_ALPHABET,
	BOARD_SLUG_LENGTH,
	LOG_ACTIONS,
	MAX_BOARDS_PER_MEMBER,
	MAX_LISTED_HIDDEN_BOARDS,
	MAX_OTHER_PUBLIC_BOARDS,
	MESSAGES
} from '../constants.js';
import { ConflictError, DatabaseError, LimitReachedError } from '../errors.js';
import { prepareBoardLogEntry } from './admin-log.js';

/** Columns of a new pedalboard, in the order of the inserts */
const BOARD_COLUMNS = 'id, name, pedals, description, isPublic, slug, createdAt, updatedAt';

/** Columns of a pedalboard that the API gives, with whether the owner hid it and why */
const BOARD_READ_COLUMNS = `${BOARD_COLUMNS}, hiddenAt, hiddenReason`;

/**
 * Columns of a public pedalboard and of its author, for its page: a board of a suspended member
 * reads as none
 */
const PAGE_COLUMNS = `boards.id, boards.userId, boards.name, boards.pedals, boards.description, boards.updatedAt,
	boards.hiddenAt, boards.hiddenReason, users.name AS authorName, users.email AS authorEmail`;

/** Condition of a public pedalboard of an active member, by its slug */
const PAGE_CONDITION = "boards.slug = ? AND boards.isPublic = 1 AND users.status = 'active'";

/**
 * Condition of a pedalboard that the owner hid and may open on its page to show it again: public,
 * of an active member. A board of a suspended member comes back to the list with its restoration.
 */
const HIDDEN_LIST_CONDITION = "boards.hiddenAt IS NOT NULL AND boards.isPublic = 1 AND users.status = 'active'";

/** Outcomes of a change of a hidden pedalboard */
export const HIDING_OUTCOMES = Object.freeze({
	changed: 'changed',
	unchanged: 'unchanged',
	ownBoard: 'ownBoard',
	notFound: 'notFound'
});

/**
 * Condition on the row of a pedalboard that hiding or showing it again needs, by whether it hides
 * it: a public board shown, or a hidden one
 */
const HIDING_CONDITIONS = Object.freeze({
	hide: 'isPublic = 1 AND hiddenAt IS NULL',
	show: 'hiddenAt IS NOT NULL'
});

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
 * @property {boolean} isHidden - Whether the owner hid it: its page answers 404 to everyone else,
 *   and its visibility cannot change until the owner shows it again.
 * @property {string} hiddenReason - Why the owner hid it, empty when it is not hidden.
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
 * A public pedalboard as the owner sees it: its page, hidden or not, and what they may do with it.
 *
 * @typedef {PublicBoard & { isHidden: boolean, hiddenReason: string, isOwnBoard: boolean }} OwnerBoard
 *   `isHidden` tells whether the owner hid it, `hiddenReason` why (empty when it is not hidden), and
 *   `isOwnBoard` whether it is a board of the owner, which they make private rather than hide.
 */

/**
 * A pedalboard that the owner hid, as the list of the admin shows it.
 *
 * @typedef {Object} HiddenBoard
 * @property {string} slug - Slug of its page, where the owner shows it again.
 * @property {string} name - Its name.
 * @property {{ name: string, email: string }} author - Display name and address of its member;
 *   the name is empty for a member who never chose one.
 * @property {string} reason - Why the owner hid it.
 * @property {string} hiddenAt - ISO date of the hiding.
 */

/**
 * A change of a hidden pedalboard: hide it with a reason, or show it again.
 *
 * @typedef {{ isHidden: true, reason: string } | { isHidden: false }} BoardHiding
 */

/**
 * The outcome of a change of a hidden pedalboard, and the board as it was read before it.
 *
 * @typedef {Object} HidingResult
 * @property {string} outcome - One of HIDING_OUTCOMES.
 * @property {{ name: string, slug: string, authorEmail: string } | null} board - Name, slug and
 *   address of the author of the board, null when none was found.
 */

/**
 * Turns a row of the boards table into a pedalboard of the API.
 *
 * @param {Object} row - Row, whose chain is a JSON text and whose visibility is 0 or 1.
 * @returns {Board} The pedalboard.
 */
const toBoard = (row) => {
	const isHidden = typeof row.hiddenAt === 'string';
	return {
		id: row.id,
		name: row.name,
		pedals: JSON.parse(row.pedals),
		description: row.description,
		isPublic: row.isPublic === 1,
		slug: row.slug,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
		isHidden,
		hiddenReason: isHidden ? row.hiddenReason : ''
	};
};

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
		const { results } = await db.prepare(`SELECT ${BOARD_READ_COLUMNS} FROM boards WHERE userId = ? ORDER BY updatedAt DESC, id`)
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
 * Changes a pedalboard of a member. The visibility of a board that the owner hid cannot change
 * until they show it again; its other fields can.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.id - Id of the pedalboard.
 * @param {Object} params.changes - Fields to change, already checked, as `readBoardChanges` gives them.
 * @param {Date} [params.now] - Time of the change; now by default.
 * @returns {Promise<Board | null>} The pedalboard once changed, or null when the member has none with this id.
 * @throws {ConflictError} When the change sets the visibility of a board that the owner hid.
 * @throws {DatabaseError} When D1 fails.
 */
export const updateBoard = async ({ db, userId, id, changes, now = new Date() }) => {
	const fields = Object.keys(changes).filter(field => CHANGEABLE_COLUMNS[field]);
	const assignments = fields.map(field => `${CHANGEABLE_COLUMNS[field]} = ?`);
	const values = fields.map(field => toColumnValue({ field, value: changes[field] }));
	const isVisibilityChange = fields.includes('isPublic');
	let row;
	try {
		row = await db.prepare(`UPDATE boards SET ${[...assignments, 'updatedAt = ?'].join(', ')}
			WHERE id = ? AND userId = ?${isVisibilityChange ? ' AND hiddenAt IS NULL' : ''}
			RETURNING ${BOARD_READ_COLUMNS}`)
			.bind(...values, now.toISOString(), id, userId)
			.first();
		if (!row && isVisibilityChange) {
			const hiddenRow = await db.prepare('SELECT 1 FROM boards WHERE id = ? AND userId = ? AND hiddenAt IS NOT NULL')
				.bind(id, userId)
				.first();
			if (hiddenRow) {
				throw new ConflictError('The owner hid this pedalboard', { reply: MESSAGES.boardHiddenByOwner });
			}
		}
	} catch (error) {
		if (error instanceof ConflictError) throw error;
		throw new DatabaseError('The pedalboard could not be changed', { cause: error });
	}
	return row ? toBoard(row) : null;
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
 * Reads the page of a public pedalboard by its slug: the board, the display name of its author and
 * their other public boards, never the hidden ones.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.slug - Slug of the page, already checked by isBoardSlug.
 * @param {boolean} params.includesHidden - Whether a board that the owner hid reads too.
 * @returns {Promise<{ row: Object, board: PublicBoard } | null>} The row of the board and its page,
 *   or null when no such board has this slug.
 */
const readBoardPage = async ({ db, slug, includesHidden }) => {
	const row = await db.prepare(`SELECT ${PAGE_COLUMNS}
		FROM boards JOIN users ON users.id = boards.userId
		WHERE ${PAGE_CONDITION}${includesHidden ? '' : ' AND boards.hiddenAt IS NULL'}`)
		.bind(slug)
		.first();
	if (!row) return null;
	const { results } = await db.prepare(`SELECT slug, name, json_array_length(pedals) AS pedalCount FROM boards
		WHERE userId = ? AND isPublic = 1 AND hiddenAt IS NULL AND id != ? ORDER BY updatedAt DESC, id LIMIT ?`)
		.bind(row.userId, row.id, MAX_OTHER_PUBLIC_BOARDS)
		.all();
	const board = {
		slug,
		name: row.name,
		description: row.description,
		pedals: JSON.parse(row.pedals),
		updatedAt: row.updatedAt,
		author: { name: row.authorName ?? '' },
		otherBoards: results.map(({ slug: otherSlug, name, pedalCount }) => ({ slug: otherSlug, name, pedalCount }))
	};
	return { row, board };
};

/**
 * Reads a public pedalboard by the slug of its page, with the display name of its author and their
 * other public boards. A private board, a deleted one, one that the owner hid and the boards of a
 * suspended member read as none alike, so that the answer tells nothing of them.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.slug - Slug of the page, already checked by isBoardSlug.
 * @returns {Promise<PublicBoard|null>} The pedalboard, or null when no public board has this slug.
 * @throws {DatabaseError} When D1 fails.
 */
export const findPublicBoard = async ({ db, slug }) => {
	try {
		const page = await readBoardPage({ db, slug, includesHidden: false });
		return page?.board ?? null;
	} catch (error) {
		throw new DatabaseError('The public pedalboard could not be read', { cause: error });
	}
};

/**
 * Reads a public pedalboard as the owner sees it: hidden or not, with the reason and whether it is
 * one of their own. A private board, a deleted one and the boards of a suspended member read as
 * none, as for anyone.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.slug - Slug of the page, already checked by isBoardSlug.
 * @param {string} params.ownerId - Id of the owner.
 * @returns {Promise<OwnerBoard | null>} The pedalboard, or null when no public board has this slug.
 * @throws {DatabaseError} When D1 fails.
 */
export const findBoardForOwner = async ({ db, slug, ownerId }) => {
	try {
		const page = await readBoardPage({ db, slug, includesHidden: true });
		if (!page) return null;
		const { row, board } = page;
		const isHidden = typeof row.hiddenAt === 'string';
		return {
			...board,
			isHidden,
			hiddenReason: isHidden ? row.hiddenReason : '',
			isOwnBoard: row.userId === ownerId
		};
	} catch (error) {
		throw new DatabaseError('The pedalboard could not be read', { cause: error });
	}
};

/**
 * Lists the pedalboards that the owner hid, the last hidden first, so that none stays hidden by
 * oversight (decision P11 of the accounts design). A board deleted by its author, or of a member
 * suspended since, is not listed: its page answers 404 to the owner too.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @returns {Promise<{ boards: HiddenBoard[], total: number }>} The first boards, and how many there
 *   are in all.
 * @throws {DatabaseError} When D1 fails.
 */
export const listHiddenBoards = async ({ db }) => {
	try {
		const [{ results }, totalRow] = await db.batch([
			db.prepare(`SELECT boards.slug, boards.name, boards.hiddenAt, boards.hiddenReason,
				users.name AS authorName, users.email AS authorEmail
				FROM boards JOIN users ON users.id = boards.userId
				WHERE ${HIDDEN_LIST_CONDITION}
				ORDER BY boards.hiddenAt DESC, boards.id LIMIT ?`)
				.bind(MAX_LISTED_HIDDEN_BOARDS),
			db.prepare(`SELECT COUNT(*) AS total FROM boards JOIN users ON users.id = boards.userId
				WHERE ${HIDDEN_LIST_CONDITION}`)
		]);
		const boards = results.map(row => ({
			slug: row.slug,
			name: row.name,
			author: { name: row.authorName ?? '', email: row.authorEmail },
			reason: row.hiddenReason,
			hiddenAt: row.hiddenAt
		}));
		return { boards, total: totalRow.results[0].total };
	} catch (error) {
		throw new DatabaseError('The hidden pedalboards could not be read', { cause: error });
	}
};

/**
 * Hides a public pedalboard with the reason of the owner, or shows a hidden one again, with its row
 * in the log, in one batch. The owner never hides one of their own boards: they make it private.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.slug - Slug of the page, already checked by isBoardSlug.
 * @param {BoardHiding} params.hiding - The change, as `readBoardHiding` gives it.
 * @param {string} params.actorId - Id of the owner.
 * @param {Date} [params.now] - Time of the change; now by default.
 * @returns {Promise<HidingResult>} The outcome, and the board as it was read.
 * @throws {DatabaseError} When D1 fails.
 */
export const changeBoardHiding = async ({ db, slug, hiding, actorId, now = new Date() }) => {
	try {
		const row = await db.prepare(`SELECT ${PAGE_COLUMNS}, boards.slug
			FROM boards JOIN users ON users.id = boards.userId
			WHERE ${PAGE_CONDITION}`)
			.bind(slug)
			.first();
		if (!row) {
			return { outcome: HIDING_OUTCOMES.notFound, board: null };
		}
		const board = { name: row.name, slug: row.slug, authorEmail: row.authorEmail };
		if (row.userId === actorId) {
			return { outcome: HIDING_OUTCOMES.ownBoard, board };
		}
		const isHidden = typeof row.hiddenAt === 'string';
		if (isHidden === hiding.isHidden) {
			return { outcome: HIDING_OUTCOMES.unchanged, board };
		}
		// Both statements apply only while the board still is as read above
		const condition = hiding.isHidden ? HIDING_CONDITIONS.hide : HIDING_CONDITIONS.show;
		const action = hiding.isHidden ? LOG_ACTIONS.hideBoard : LOG_ACTIONS.showBoard;
		const [, update] = await db.batch([
			prepareBoardLogEntry({ db, change: { action, actorId, boardId: row.id }, condition, now }),
			db.prepare(`UPDATE boards SET hiddenAt = ?, hiddenReason = ? WHERE id = ? AND ${condition}`)
				.bind(hiding.isHidden ? now.toISOString() : null, hiding.isHidden ? hiding.reason : '', row.id)
		]);
		const outcome = update.meta.changes > 0 ? HIDING_OUTCOMES.changed : HIDING_OUTCOMES.unchanged;
		return { outcome, board };
	} catch (error) {
		throw new DatabaseError('The pedalboard could not be hidden or shown', { cause: error });
	}
};
