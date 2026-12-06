// Queries of the members page of the admin (#298): the list with its search, and the changes of
// the role or the status of a member, each with its row in the log, in one batch. A suspension keeps
// its reason on the member until they are restored (#333). The owner never changes here: their role
// comes from the command of the checklist (decision 0017).
import { ACCOUNT_STATUSES, LOG_ACTIONS, MAX_LISTED_MEMBERS, ROLES } from '../constants.js';
import { DatabaseError } from '../errors.js';
import { prepareMemberLogEntry } from './admin-log.js';

/** Columns of a member in the list, with the counts of their boards and of their plugins */
const MEMBER_COLUMNS = `users.id, users.name, users.email, users.role, users.status, users.createdAt,
	(SELECT COUNT(*) FROM boards WHERE boards.userId = users.id) AS boardCount,
	(SELECT COUNT(*) FROM plugins WHERE plugins.memberId = users.id) AS pluginCount`;

/** Condition of a search on the name or the address, `\` escaping the wildcards of LIKE */
const SEARCH_CONDITION = "(? = '' OR users.name LIKE ? ESCAPE '\\' OR users.email LIKE ? ESCAPE '\\')";

/** Wildcards of LIKE, which a search takes as plain characters */
const LIKE_WILDCARDS = /[\\%_]/g;

/** Outcomes of a change of a member */
export const MEMBER_CHANGE_OUTCOMES = Object.freeze({
	changed: 'changed',
	unchanged: 'unchanged',
	owner: 'owner',
	notFound: 'notFound'
});

/**
 * Columns that a change of a member may set, with the action of the log that each new value records
 */
const CHANGES = Object.freeze({
	role: Object.freeze({ [ROLES.author]: LOG_ACTIONS.makeAuthor, [ROLES.member]: LOG_ACTIONS.removeAuthor }),
	status: Object.freeze({ [ACCOUNT_STATUSES.suspended]: LOG_ACTIONS.suspend, [ACCOUNT_STATUSES.active]: LOG_ACTIONS.restore })
});

/**
 * A member, as the members page shows them.
 *
 * @typedef {Object} ListedMember
 * @property {string} id - Their id.
 * @property {string} name - Their display name, perhaps empty.
 * @property {string} email - Their address, which only the owner reads.
 * @property {'member' | 'author' | 'owner'} role - Their role.
 * @property {'active' | 'suspended'} status - Their status.
 * @property {string} createdAt - ISO date of their sign-up.
 * @property {number} boardCount - Count of their pedalboards.
 * @property {number} pluginCount - Count of the plugins credited to them.
 */

/**
 * A change of a member: exactly one of a role and a status, and the reason of a suspension.
 *
 * @typedef {{ role: string } | { status: 'active' } | { status: 'suspended', reason: string }} MemberChange
 */

/**
 * Turns a search into the pattern of LIKE: its wildcards as plain characters, inside `%`.
 *
 * @param {string} query - The search, trimmed.
 * @returns {string} The pattern, such as `%lea%`.
 */
export const toSearchPattern = query => `%${query.replace(LIKE_WILDCARDS, character => `\\${character}`)}%`;

/**
 * Runs D1 queries of the members, turning their failure into a DatabaseError.
 *
 * @template T
 * @param {Object} params
 * @param {() => Promise<T>} params.run - The queries.
 * @param {string} params.failure - What failed, for the logs.
 * @returns {Promise<T>} What they give.
 * @throws {DatabaseError} When D1 fails.
 */
const queryMembers = async ({ run, failure }) => {
	try {
		return await run();
	} catch (error) {
		throw new DatabaseError(failure, { cause: error });
	}
};

/**
 * Lists the members whose name or address holds the search, the owner first, then by sign-up.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} [params.query] - The search, trimmed; empty for every member.
 * @returns {Promise<{ members: ListedMember[], total: number }>} Up to MAX_LISTED_MEMBERS members,
 *   and how many match.
 * @throws {DatabaseError} When D1 fails.
 */
export const listMembers = ({ db, query = '' }) => queryMembers({
	failure: 'The members could not be read',
	run: async () => {
		const pattern = toSearchPattern(query);
		const searchValues = [query, pattern, pattern];
		const [{ results }, totalRow] = await db.batch([
			db.prepare(`SELECT ${MEMBER_COLUMNS} FROM users WHERE ${SEARCH_CONDITION}
				ORDER BY users.role = ? DESC, users.createdAt, users.id LIMIT ?`)
				.bind(...searchValues, ROLES.owner, MAX_LISTED_MEMBERS),
			db.prepare(`SELECT COUNT(*) AS total FROM users WHERE ${SEARCH_CONDITION}`).bind(...searchValues)
		]);
		return { members: results, total: totalRow.results[0].total };
	}
});

/**
 * Reads the address of a member, to send them an email.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.id - Their id.
 * @returns {Promise<string | null>} The address, or null when none has this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const findMemberEmail = ({ db, id }) => queryMembers({
	failure: 'The address of the member could not be read',
	run: async () => {
		const row = await db.prepare('SELECT email FROM users WHERE id = ?').bind(id).first();
		return row?.email ?? null;
	}
});

/**
 * Reads one member, as the members page shows them.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.id - Their id.
 * @returns {Promise<ListedMember | null>} The member, or null when none has this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const findMember = ({ db, id }) => queryMembers({
	failure: 'The member could not be read',
	run: () => db.prepare(`SELECT ${MEMBER_COLUMNS} FROM users WHERE users.id = ?`).bind(id).first()
});

/**
 * Tells whether a change of a member, its reason aside, holds exactly one known column with a value
 * it may take.
 *
 * @param {unknown} columns - Change, without its reason.
 * @returns {boolean} Whether it names one column and a value it may take.
 */
export const isMemberColumnChange = (columns) => {
	if (columns === null || typeof columns !== 'object' || Array.isArray(columns)) {
		return false;
	}
	const entries = Object.entries(columns);
	if (entries.length !== 1) {
		return false;
	}
	const [[column, value]] = entries;
	return Object.hasOwn(CHANGES, column) && Object.hasOwn(CHANGES[column], value);
};

/**
 * Tells whether a change of a member is valid: one known column with a value it may take, and a
 * reason for a suspension, which no other change takes.
 *
 * @param {unknown} change - Change, as the route read it.
 * @returns {boolean} Whether it is valid.
 */
export const isMemberChange = (change) => {
	if (change === null || typeof change !== 'object' || Array.isArray(change)) {
		return false;
	}
	const { reason, ...columns } = change;
	if (!isMemberColumnChange(columns)) {
		return false;
	}
	const isSuspension = columns.status === ACCOUNT_STATUSES.suspended;
	if (!isSuspension) {
		return reason === undefined;
	}
	return typeof reason === 'string' && reason.trim() !== '';
};

/**
 * Applies a valid change of a member: see changeMember.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.id - Id of the member.
 * @param {MemberChange} params.change - The change.
 * @param {string} params.actorId - Id of the owner.
 * @param {Date} params.now - Time of the change.
 * @returns {Promise<string>} One of MEMBER_CHANGE_OUTCOMES.
 */
const applyMemberChange = async ({ db, id, change, actorId, now }) => {
	const { reason, ...columns } = change;
	const [[column, value]] = Object.entries(columns);
	const current = await db.prepare('SELECT role, status FROM users WHERE id = ?').bind(id).first();
	if (!current) {
		return MEMBER_CHANGE_OUTCOMES.notFound;
	}
	if (current.role === ROLES.owner) {
		return MEMBER_CHANGE_OUTCOMES.owner;
	}
	if (current[column] === value) {
		return MEMBER_CHANGE_OUTCOMES.unchanged;
	}
	// Both statements apply only while the member holds the value read above, and is not the owner
	const condition = `${column} = ? AND role != ?`;
	const values = [current[column], ROLES.owner];
	const isSuspension = column === 'status' && value === ACCOUNT_STATUSES.suspended;
	// A change of the status sets the reason of a suspension, and erases it on restoration
	const isStatus = column === 'status';
	const reasonSet = isStatus ? ', suspensionReason = ?' : '';
	const reasonValues = isStatus ? [isSuspension ? reason : null] : [];
	const [, update] = await db.batch([
		prepareMemberLogEntry({ db, change: { action: CHANGES[column][value], actorId, memberId: id }, condition, values, now }),
		db.prepare(`UPDATE users SET ${column} = ?${reasonSet}, updatedAt = ? WHERE id = ? AND ${condition}`)
			.bind(value, ...reasonValues, now.toISOString(), id, ...values),
		...(isSuspension ? [db.prepare('DELETE FROM sessions WHERE userId = ?').bind(id)] : [])
	]);
	return update.meta.changes > 0 ? MEMBER_CHANGE_OUTCOMES.changed : MEMBER_CHANGE_OUTCOMES.unchanged;
};

/**
 * Changes the role or the status of a member, with its row in the log, unless they are the owner.
 * Suspending them also ends their sessions, so that they are signed out at once, and keeps its
 * reason; restoring them erases it.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.id - Id of the member.
 * @param {MemberChange} params.change - The change, valid for isMemberChange.
 * @param {string} params.actorId - Id of the owner.
 * @param {Date} [params.now] - Time of the change; now by default.
 * @returns {Promise<string>} One of MEMBER_CHANGE_OUTCOMES.
 * @throws {TypeError} When the change is not valid, which would name an unknown column.
 * @throws {DatabaseError} When D1 fails.
 */
export const changeMember = ({ db, id, change, actorId, now = new Date() }) => {
	if (!isMemberChange(change)) {
		throw new TypeError('A change of a member sets one role or one status, with the reason of a suspension');
	}
	return queryMembers({ failure: 'The member could not be changed', run: () => applyMemberChange({ db, id, change, actorId, now }) });
};
