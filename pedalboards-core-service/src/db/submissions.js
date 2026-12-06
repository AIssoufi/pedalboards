// Queries of the plugins that members propose (migrations/0006_create_submissions.sql). Each one
// names the author, so that no member reads or changes the proposals of another. None of them
// writes a plugin: only the approval of the owner does (#298).
import {
	MAX_KEPT_SUBMISSIONS, MESSAGES, OPEN_SUBMISSION_STATUSES, SUBMISSION_KINDS, SUBMISSION_STATUSES
} from '../constants.js';
import { ConflictError, DatabaseError, LimitReachedError } from '../errors.js';
import { toPlugin } from './plugins.js';

/** Columns of a proposal that the API gives, with the key of its picture */
const SUBMISSION_COLUMNS = 'id, kind, pluginId, fields, imageKey, status, note, createdAt, updatedAt, decidedAt';

/** Placeholders of OPEN_SUBMISSION_STATUSES in a query */
const OPEN_STATUS_PLACEHOLDERS = OPEN_SUBMISSION_STATUSES.map(() => '?').join(', ');

/** Start of the message of SQLite when a proposal meets another open one of the same plugin */
const UNIQUE_CONSTRAINT_MESSAGE = 'UNIQUE constraint failed';

/**
 * A proposal of a member, as the API gives it.
 *
 * @typedef {Object} Submission
 * @property {string} id - Random id, a UUID.
 * @property {'new' | 'update'} kind - A new plugin, or changes to a plugin of its author.
 * @property {string} pluginId - Id of the plugin: the one that the name gives for a new plugin.
 * @property {import('../utils/proposal-form.js').ProposedFields} fields - Proposed fields: all of
 *   them for a new plugin, those that change for an update.
 * @property {boolean} hasImage - Whether it proposes a picture.
 * @property {'pending' | 'changes_requested' | 'approved' | 'rejected'} status - Where it stands.
 * @property {string | null} note - Answer of the owner, once they asked for changes or rejected it.
 * @property {string} createdAt - ISO date of its first sending.
 * @property {string} updatedAt - ISO date of its last sending.
 * @property {string | null} decidedAt - ISO date of the last answer of the owner.
 */

/**
 * A plugin credited to a member, as the API gives it, with the date it went live.
 *
 * @typedef {Record<string, unknown> & { liveSince: string | null }} MemberPlugin
 */

/**
 * Turns a row of the submissions table into a proposal of the API.
 *
 * @param {Record<string, unknown>} row - Row, whose fields are a JSON text.
 * @returns {Submission} The proposal.
 */
export const toSubmission = row => ({
	id: row.id,
	kind: row.kind,
	pluginId: row.pluginId,
	fields: JSON.parse(row.fields),
	hasImage: row.imageKey !== null,
	status: row.status,
	note: row.note ?? null,
	createdAt: row.createdAt,
	updatedAt: row.updatedAt,
	decidedAt: row.decidedAt ?? null
});

/**
 * Tells whether a failed query met the open proposal of the same plugin.
 *
 * @param {unknown} error - Error of D1.
 * @returns {boolean} Whether it broke the unique index of the open proposals.
 */
const isOpenProposalConflict = error => String(error?.message).includes(UNIQUE_CONSTRAINT_MESSAGE);

/**
 * Raises the error of a query that wrote a proposal: a conflict when another proposal of the same
 * plugin is open, a database error otherwise.
 *
 * @param {Object} params
 * @param {unknown} params.error - Error of D1.
 * @param {string} params.pluginId - Id of the plugin of the proposal.
 * @param {string} params.failure - What failed, for the logs.
 * @throws {ConflictError | DatabaseError} Always.
 */
const throwWriteError = ({ error, pluginId, failure }) => {
	if (isOpenProposalConflict(error)) {
		throw new ConflictError(`A proposal of ${pluginId} is already open`, { reply: MESSAGES.submissionOpen, cause: error });
	}
	throw new DatabaseError(failure, { cause: error });
};

/**
 * Lists the plugins credited to a member, by name, each with the date of the approval that put it
 * on the site.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins and the accounts.
 * @param {string} params.userId - Id of the member.
 * @returns {Promise<MemberPlugin[]>} The plugins; `liveSince` is null for a plugin that the owner
 *   credited to them by hand.
 * @throws {DatabaseError} When D1 fails.
 */
export const listMemberPlugins = async ({ db, userId }) => {
	try {
		const { results } = await db.prepare(`SELECT plugins.*, (
				SELECT MIN(submissions.decidedAt) FROM submissions
				WHERE submissions.pluginId = plugins.id AND submissions.authorId = plugins.memberId
					AND submissions.kind = ? AND submissions.status = ?
			) AS liveSince
			FROM plugins WHERE memberId = ? ORDER BY name COLLATE NOCASE, id`)
			.bind(SUBMISSION_KINDS.new, SUBMISSION_STATUSES.approved, userId)
			.all();
		return results.map(row => ({ ...toPlugin(row), liveSince: row.liveSince ?? null }));
	} catch (error) {
		throw new DatabaseError('The plugins of the member could not be read', { cause: error });
	}
};

/**
 * Reads a plugin with the member credited with it, which tells whether a member may propose
 * changes to it.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {string} params.id - Id of the plugin.
 * @returns {Promise<{ plugin: Record<string, unknown>, memberId: string | null } | null>} The plugin
 *   as the API gives it and the id of its member, null for the owner; null when no plugin has this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const findCreditedPlugin = async ({ db, id }) => {
	try {
		const row = await db.prepare('SELECT * FROM plugins WHERE id = ?').bind(id).first();
		return row && { plugin: toPlugin(row), memberId: row.memberId ?? null };
	} catch (error) {
		throw new DatabaseError('The plugin could not be read', { cause: error });
	}
};

/**
 * Lists the proposals of a member that are not approved, the last sent first: an approved one
 * lives on as its plugin.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @returns {Promise<Submission[]>} The proposals.
 * @throws {DatabaseError} When D1 fails.
 */
export const listSubmissions = async ({ db, userId }) => {
	try {
		const { results } = await db.prepare(`SELECT ${SUBMISSION_COLUMNS} FROM submissions
			WHERE authorId = ? AND status != ? ORDER BY updatedAt DESC, id`)
			.bind(userId, SUBMISSION_STATUSES.approved)
			.all();
		return results.map(toSubmission);
	} catch (error) {
		throw new DatabaseError('The proposals could not be read', { cause: error });
	}
};

/**
 * Reads one proposal of a member, whatever its status.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.id - Id of the proposal.
 * @returns {Promise<Submission | null>} The proposal, or null when the member has none with this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const findSubmission = async ({ db, userId, id }) => {
	try {
		const row = await db.prepare(`SELECT ${SUBMISSION_COLUMNS} FROM submissions WHERE id = ? AND authorId = ?`)
			.bind(id, userId)
			.first();
		return row ? toSubmission(row) : null;
	} catch (error) {
		throw new DatabaseError('The proposal could not be read', { cause: error });
	}
};

/**
 * Sends a proposal for review, unless the member keeps MAX_KEPT_SUBMISSIONS that are not approved.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {Object} params.submission - The proposal, already checked.
 * @param {string} params.submission.id - Its id, drawn before its picture is saved under it.
 * @param {'new' | 'update'} params.submission.kind - Its kind.
 * @param {string} params.submission.pluginId - Id of its plugin.
 * @param {Object} params.submission.fields - Its fields.
 * @param {string | null} params.submission.imageKey - Key of its picture, or null without one.
 * @param {Date} [params.now] - Time of the sending; now by default.
 * @returns {Promise<Submission>} The proposal, pending.
 * @throws {ConflictError} When another proposal of the same plugin is open.
 * @throws {LimitReachedError} When the member keeps as many proposals as they may.
 * @throws {DatabaseError} When D1 fails.
 */
export const createSubmission = async ({ db, userId, submission, now = new Date() }) => {
	const date = now.toISOString();
	const row = {
		id: submission.id,
		kind: submission.kind,
		pluginId: submission.pluginId,
		fields: JSON.stringify(submission.fields),
		imageKey: submission.imageKey,
		status: SUBMISSION_STATUSES.pending,
		note: null,
		createdAt: date,
		updatedAt: date,
		decidedAt: null
	};
	let changes;
	try {
		({ meta: { changes } } = await db.prepare(`INSERT INTO submissions (authorId, ${SUBMISSION_COLUMNS})
			SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
			WHERE (SELECT COUNT(*) FROM submissions WHERE authorId = ? AND status != ?) < ?`)
			.bind(userId, ...Object.values(row), userId, SUBMISSION_STATUSES.approved, MAX_KEPT_SUBMISSIONS)
			.run());
	} catch (error) {
		throwWriteError({ error, pluginId: row.pluginId, failure: 'The proposal could not be saved' });
	}
	if (changes === 0) {
		throw new LimitReachedError(`A member keeps ${MAX_KEPT_SUBMISSIONS} proposals at most`);
	}
	return toSubmission(row);
};

/**
 * Sends a proposal again for review, with its fields replaced, while it is in review or the owner
 * asked for changes. The note of the owner stays, for the next review.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.id - Id of the proposal.
 * @param {Object} params.changes - The new version, already checked.
 * @param {string} params.changes.pluginId - Id of its plugin, which the name of a new plugin may change.
 * @param {Object} params.changes.fields - Its fields.
 * @param {string | null} params.changes.imageKey - Key of a new picture, or null to keep the former one.
 * @param {Date} [params.now] - Time of the sending; now by default.
 * @returns {Promise<Submission | null>} The proposal, pending again, or null when the member has no
 *   open proposal with this id.
 * @throws {ConflictError} When the new id of a new plugin meets another open proposal.
 * @throws {DatabaseError} When D1 fails.
 */
export const resendSubmission = async ({ db, userId, id, changes, now = new Date() }) => {
	try {
		const row = await db.prepare(`UPDATE submissions
			SET pluginId = ?, fields = ?, imageKey = COALESCE(?, imageKey), status = ?, updatedAt = ?
			WHERE id = ? AND authorId = ? AND status IN (${OPEN_STATUS_PLACEHOLDERS})
			RETURNING ${SUBMISSION_COLUMNS}`)
			.bind(
				changes.pluginId, JSON.stringify(changes.fields), changes.imageKey, SUBMISSION_STATUSES.pending,
				now.toISOString(), id, userId, ...OPEN_SUBMISSION_STATUSES
			)
			.first();
		return row ? toSubmission(row) : null;
	} catch (error) {
		throwWriteError({ error, pluginId: changes.pluginId, failure: 'The proposal could not be sent again' });
		return null;
	}
};

/**
 * Deletes a proposal of a member that is not approved: withdraws it from the review, or clears a
 * rejected one.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.id - Id of the proposal.
 * @returns {Promise<{ imageKey: string | null } | null>} The key of its picture, to delete, or null
 *   when the member has no such proposal.
 * @throws {DatabaseError} When D1 fails.
 */
export const deleteSubmission = async ({ db, userId, id }) => {
	try {
		const row = await db.prepare('DELETE FROM submissions WHERE id = ? AND authorId = ? AND status != ? RETURNING imageKey')
			.bind(id, userId, SUBMISSION_STATUSES.approved)
			.first();
		return row ? { imageKey: row.imageKey ?? null } : null;
	} catch (error) {
		throw new DatabaseError('The proposal could not be deleted', { cause: error });
	}
};

/**
 * Lists the keys of the pictures of the proposals of a member, which go with their account.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @returns {Promise<string[]>} The keys.
 * @throws {DatabaseError} When D1 fails.
 */
export const listSubmissionImageKeys = async ({ db, userId }) => {
	try {
		const { results } = await db.prepare('SELECT imageKey FROM submissions WHERE authorId = ? AND imageKey IS NOT NULL')
			.bind(userId)
			.all();
		return results.map(({ imageKey }) => imageKey);
	} catch (error) {
		throw new DatabaseError('The pictures of the proposals could not be read', { cause: error });
	}
};
