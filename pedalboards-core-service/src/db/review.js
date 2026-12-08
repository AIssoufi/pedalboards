// Queries of the review of the proposals by the owner (#298): the queue by status, one proposal
// with its author, and the decisions. A decision changes the proposal, the plugin and the role of
// the author together with its row in the log, in one batch: all of it happens, or none of it.
// The proposals of a suspended member are paused: the open ones leave the queue until the owner
// restores the account.
import {
	ACCOUNT_STATUSES, LOG_ACTIONS, OPEN_SUBMISSION_STATUSES, ROLES, SUBMISSION_KINDS, SUBMISSION_STATUSES
} from '../constants.js';
import { DatabaseError } from '../errors.js';
import { prepareGuardedLogEntry, prepareMemberLogEntry } from './admin-log.js';
import { toColumnValues } from './plugin-writes.js';
import { toPlugin } from './plugins.js';
import { toSubmission } from './submissions.js';

/** Most proposals of one status that the queue lists */
export const MAX_LISTED_SUBMISSIONS = 50;

/** Columns of a proposal under review, with its picture key and its author */
const REVIEW_COLUMNS = `submissions.id, submissions.kind, submissions.pluginId, submissions.fields,
	submissions.imageKey, submissions.status, submissions.note, submissions.createdAt,
	submissions.updatedAt, submissions.decidedAt, submissions.authorId,
	users.name AS authorName, users.role AS authorRole, users.status AS authorStatus`;

/** Placeholders of OPEN_SUBMISSION_STATUSES in a query */
const OPEN_STATUS_PLACEHOLDERS = OPEN_SUBMISSION_STATUSES.map(() => '?').join(', ');

/**
 * Condition of the proposals that the queue shows: all of them, but the open ones of a suspended
 * member, which are paused
 */
const SHOWN_CONDITION = `(users.status = ? OR submissions.status NOT IN (${OPEN_STATUS_PLACEHOLDERS}))`;

/** Values of the placeholders of SHOWN_CONDITION */
const SHOWN_VALUES = [ACCOUNT_STATUSES.active, ...OPEN_SUBMISSION_STATUSES];

/** Order of each tab: the queue waits oldest first, the answered ones show the last answer first */
const ORDER_BY_STATUS = Object.freeze({
	[SUBMISSION_STATUSES.pending]: 'submissions.updatedAt, submissions.id',
	[SUBMISSION_STATUSES.changesRequested]: 'submissions.decidedAt DESC, submissions.id',
	[SUBMISSION_STATUSES.approved]: 'submissions.decidedAt DESC, submissions.id',
	[SUBMISSION_STATUSES.rejected]: 'submissions.decidedAt DESC, submissions.id'
});

/** Parts of the messages of SQLite when a decision meets a change made in between */
const FAILURE_MARKERS = Object.freeze({
	// The guard of the log: the proposal was no longer the pending version reviewed
	submissionChanged: 'NOT NULL constraint failed: admin_log.action',
	// The guard of the plugin write: the plugin is gone, or credited to someone else
	pluginGone: 'NOT NULL constraint failed: submissions.kind',
	// A plugin took the id of the new one
	pluginTaken: 'UNIQUE constraint failed: plugins.id'
});

/** Outcomes of a decision */
export const DECISION_OUTCOMES = Object.freeze({
	decided: 'decided',
	submissionChanged: 'submissionChanged',
	pluginGone: 'pluginGone',
	pluginTaken: 'pluginTaken'
});

/**
 * The author of a proposal, as the review shows them.
 *
 * @typedef {Object} ReviewAuthor
 * @property {string} id - Their id.
 * @property {string} name - Their display name, perhaps empty.
 * @property {'member' | 'author' | 'owner'} role - Their role.
 * @property {'active' | 'suspended'} status - Their status: the proposals of a suspended member wait.
 */

/**
 * A proposal under review, with its author.
 *
 * @typedef {import('./submissions.js').Submission & { author: ReviewAuthor, imageKey: string | null }} ReviewedSubmission
 */

/**
 * Turns a row of REVIEW_COLUMNS into a proposal under review.
 *
 * @param {Record<string, unknown>} row - The row.
 * @returns {ReviewedSubmission} The proposal, with its author and the key of its picture.
 */
const toReviewedSubmission = row => ({
	...toSubmission(row),
	imageKey: row.imageKey ?? null,
	author: { id: row.authorId, name: row.authorName, role: row.authorRole, status: row.authorStatus }
});

/**
 * Runs D1 queries of the review, turning their failure into a DatabaseError.
 *
 * @template T
 * @param {Object} params
 * @param {() => Promise<T>} params.run - The queries.
 * @param {string} params.failure - What failed, for the logs.
 * @returns {Promise<T>} What they give.
 * @throws {DatabaseError} When D1 fails.
 */
const queryReview = async ({ run, failure }) => {
	try {
		return await run();
	} catch (error) {
		throw new DatabaseError(failure, { cause: error });
	}
};

/**
 * Counts the proposals that the queue shows, by status.
 *
 * @param {D1Database} db - Database of the accounts.
 * @returns {Promise<Record<string, number>>} The count of each status of SUBMISSION_STATUSES, 0 for
 *   a status without proposal.
 * @throws {DatabaseError} When D1 fails.
 */
export const countReviewQueue = db => queryReview({
	failure: 'The proposals could not be counted',
	run: async () => {
		const { results } = await db.prepare(`SELECT submissions.status AS status, COUNT(*) AS count
			FROM submissions JOIN users ON users.id = submissions.authorId
			WHERE ${SHOWN_CONDITION} GROUP BY submissions.status`)
			.bind(...SHOWN_VALUES)
			.all();
		const counts = Object.fromEntries(Object.values(SUBMISSION_STATUSES).map(status => [status, 0]));
		results.forEach(({ status, count }) => {
			counts[status] = count;
		});
		return counts;
	}
});

/**
 * Lists the proposals of one status that the queue shows, in the order of its tab.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.status - One of SUBMISSION_STATUSES.
 * @returns {Promise<ReviewedSubmission[]>} Up to MAX_LISTED_SUBMISSIONS proposals.
 * @throws {DatabaseError} When D1 fails.
 */
export const listReviewQueue = ({ db, status }) => queryReview({
	failure: 'The proposals could not be read',
	run: async () => {
		const { results } = await db.prepare(`SELECT ${REVIEW_COLUMNS}
			FROM submissions JOIN users ON users.id = submissions.authorId
			WHERE submissions.status = ? AND ${SHOWN_CONDITION}
			ORDER BY ${ORDER_BY_STATUS[status]} LIMIT ?`)
			.bind(status, ...SHOWN_VALUES, MAX_LISTED_SUBMISSIONS)
			.all();
		return results.map(toReviewedSubmission);
	}
});

/**
 * Reads one proposal for the review, whatever its status or its author.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.id - Id of the proposal.
 * @returns {Promise<ReviewedSubmission | null>} The proposal, or null when none has this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const findReviewedSubmission = ({ db, id }) => queryReview({
	failure: 'The proposal could not be read',
	run: async () => {
		const row = await db.prepare(`SELECT ${REVIEW_COLUMNS}
			FROM submissions JOIN users ON users.id = submissions.authorId WHERE submissions.id = ?`)
			.bind(id)
			.first();
		return row ? toReviewedSubmission(row) : null;
	}
});

/**
 * Reads the plugins that hold the ids of some proposals, with the member credited with each one.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {string[]} params.ids - Ids of the plugins.
 * @returns {Promise<Map<string, { plugin: Record<string, unknown>, memberId: string | null }>>} Each
 *   plugin found, by id, as the API gives it.
 * @throws {DatabaseError} When D1 fails.
 */
export const findCreditedPlugins = ({ db, ids }) => queryReview({
	failure: 'The plugins of the proposals could not be read',
	run: async () => {
		if (!ids.length) {
			return new Map();
		}
		// One placeholder for all the ids, under the limit of the bound values of D1
		const { results } = await db.prepare('SELECT * FROM plugins WHERE id IN (SELECT value FROM json_each(?))')
			.bind(JSON.stringify(ids))
			.all();
		return new Map(results.map(row => [row.id, { plugin: toPlugin(row), memberId: row.memberId ?? null }]));
	}
});

/**
 * Counts the plugins credited to a member, which the review shows beside their name.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {string} params.memberId - Id of the member.
 * @returns {Promise<number>} The count.
 * @throws {DatabaseError} When D1 fails.
 */
export const countMemberPlugins = ({ db, memberId }) => queryReview({
	failure: 'The plugins of the member could not be counted',
	run: async () => {
		const row = await db.prepare('SELECT COUNT(*) AS count FROM plugins WHERE memberId = ?').bind(memberId).first();
		return row.count;
	}
});

/**
 * Gives the next proposal that waits for a decision, the oldest first, past the one just decided.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} [params.excludedId] - Id of a proposal to leave out, such as the one on screen.
 * @returns {Promise<string | null>} Its id, or null when the queue is empty.
 * @throws {DatabaseError} When D1 fails.
 */
export const findNextPendingId = ({ db, excludedId = '' }) => queryReview({
	failure: 'The next proposal could not be read',
	run: async () => {
		const row = await db.prepare(`SELECT submissions.id AS id
			FROM submissions JOIN users ON users.id = submissions.authorId
			WHERE submissions.status = ? AND users.status = ? AND submissions.id != ?
			ORDER BY submissions.updatedAt, submissions.id LIMIT 1`)
			.bind(SUBMISSION_STATUSES.pending, ACCOUNT_STATUSES.active, excludedId)
			.first();
		return row?.id ?? null;
	}
});

/**
 * Prepares the change of the status of a proposal, which applies only to the pending version that
 * the owner reviewed.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {ReviewedSubmission} params.submission - The proposal, as the owner reviewed it.
 * @param {string} params.status - Its new status.
 * @param {string | null} params.note - The note of the owner, null for an approval.
 * @param {boolean} [params.dropsImage=false] - Whether the proposal forgets its private picture,
 *   which an approval makes public under the plugin.
 * @param {Date} params.now - Time of the decision.
 * @returns {D1PreparedStatement} The update.
 */
const prepareStatusChange = ({ db, submission, status, note, dropsImage = false, now }) => db
	.prepare(`UPDATE submissions SET status = ?, note = ?, decidedAt = ?, imageKey = CASE WHEN ? THEN NULL ELSE imageKey END
		WHERE id = ? AND status = ? AND updatedAt = ?`)
	.bind(status, note, now.toISOString(), dropsImage ? 1 : 0, submission.id, SUBMISSION_STATUSES.pending, submission.updatedAt);

/**
 * Prepares the write of the plugin of an approved proposal: the new plugin, credited to the author,
 * or the changes to their plugin, which applies only while the plugin is still theirs. A proposed
 * picture replaces the copies and the size of the former image with its own, or with none.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {ReviewedSubmission} params.submission - The proposal.
 * @param {string | undefined} params.screenshotUrl - Address of its picture once public, if it has one.
 * @param {Array<{ url: string, width: number }>} [params.screenshotCopies] - Copies of that picture;
 *   none by default.
 * @param {Partial<import('../utils/image-size.js').ImageSize>} [params.imageSize] - Size of that
 *   picture; none by default.
 * @returns {D1PreparedStatement} The insert or the update.
 */
const preparePluginWrite = ({ db, submission, screenshotUrl, screenshotCopies = [], imageSize = {} }) => {
	const pictureColumns = screenshotUrl === undefined ? {} : {
		screenshotUrl,
		screenshotCopies,
		imageWidth: imageSize?.imageWidth ?? null,
		imageHeight: imageSize?.imageHeight ?? null
	};
	const columnValues = toColumnValues({ ...submission.fields, ...pictureColumns });
	const values = columnValues.map(([, value]) => value);
	if (submission.kind === SUBMISSION_KINDS.new) {
		const columns = ['id', ...columnValues.map(([column]) => column), 'memberId'];
		const placeholders = columns.map(() => '?').join(', ');
		return db.prepare(`INSERT INTO plugins (${columns.join(', ')}) VALUES (${placeholders})`)
			.bind(submission.pluginId, ...values, submission.author.id);
	}
	// Changes that no longer change any field still touch the row, so that the guard sees it
	const assignments = columnValues.map(([column]) => `${column} = ?`).join(', ') || 'id = id';
	return db.prepare(`UPDATE plugins SET ${assignments} WHERE id = ? AND memberId = ?`)
		.bind(...values, submission.pluginId, submission.author.id);
};

/**
 * Prepares the guard of the plugin write: when it changed no row, the plugin is gone or no longer
 * the author's, and this update sets a NOT NULL column to NULL, which fails the whole batch.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.id - Id of the proposal.
 * @returns {D1PreparedStatement} The guard, to run right after the plugin write.
 */
const preparePluginWriteGuard = ({ db, id }) => db
	.prepare('UPDATE submissions SET kind = CASE WHEN changes() = 1 THEN kind END WHERE id = ?')
	.bind(id);

/**
 * Tells which change made in between a failed decision met, from the message of D1.
 *
 * @param {unknown} error - Error of the batch.
 * @returns {string | null} One of DECISION_OUTCOMES, or null for any other failure.
 */
export const toDecisionConflict = (error) => {
	const message = String(error?.message ?? '');
	const [outcome] = Object.entries(FAILURE_MARKERS).find(([, marker]) => message.includes(marker)) ?? [null];
	return outcome;
};

/**
 * Runs the batch of a decision, and tells how it went.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {D1PreparedStatement[]} params.statements - The statements of the decision.
 * @param {string} params.failure - What failed, for the logs.
 * @returns {Promise<string>} One of DECISION_OUTCOMES.
 * @throws {DatabaseError} When D1 fails for any other reason.
 */
const runDecision = async ({ db, statements, failure }) => {
	try {
		await db.batch(statements);
		return DECISION_OUTCOMES.decided;
	} catch (error) {
		const conflict = toDecisionConflict(error);
		if (conflict) {
			return conflict;
		}
		throw new DatabaseError(failure, { cause: error });
	}
};

/**
 * Asks for changes to a proposal, or rejects it, with the note of the owner, and logs it.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {ReviewedSubmission} params.submission - The proposal, as the owner reviewed it.
 * @param {string} params.decision - DECISIONS.askChanges or DECISIONS.reject.
 * @param {string} params.status - The status that it gives.
 * @param {string} params.note - The note of the owner, which the author reads.
 * @param {string} params.actorId - Id of the owner.
 * @param {Date} [params.now] - Time of the decision; now by default.
 * @returns {Promise<string>} DECISION_OUTCOMES.decided, or submissionChanged when the author sent
 *   or withdrew it in between.
 * @throws {DatabaseError} When D1 fails.
 */
export const answerSubmission = ({ db, submission, decision, status, note, actorId, now = new Date() }) => runDecision({
	db,
	failure: 'The decision could not be saved',
	statements: [
		prepareStatusChange({ db, submission, status, note, now }),
		prepareGuardedLogEntry({
			db,
			change: { action: decision, actorId, memberId: submission.author.id, submissionId: submission.id, pluginId: submission.pluginId },
			now
		})
	]
});

/**
 * Approves a proposal: it writes the plugin, credited to the author, marks the proposal approved,
 * and makes a member an author on their first approval, each with its row in the log. The picture,
 * if any, is already public under the plugin: the route puts it there first.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins and the accounts.
 * @param {ReviewedSubmission} params.submission - The proposal, as the owner reviewed it.
 * @param {string | undefined} params.screenshotUrl - Address of the public picture, if it has one.
 * @param {Array<{ url: string, width: number }>} [params.screenshotCopies] - Its resized copies;
 *   none by default.
 * @param {Partial<import('../utils/image-size.js').ImageSize>} [params.imageSize] - Its size in
 *   pixels; none by default, which empties the size of the former image.
 * @param {string} params.actorId - Id of the owner.
 * @param {Date} [params.now] - Time of the decision; now by default.
 * @returns {Promise<string>} One of DECISION_OUTCOMES: decided, or the change made in between.
 * @throws {DatabaseError} When D1 fails.
 */
export const approveSubmission = ({
	db, submission, screenshotUrl, screenshotCopies, imageSize, actorId, now = new Date()
}) => {
	const memberId = submission.author.id;
	const change = { actorId, memberId, submissionId: submission.id, pluginId: submission.pluginId };
	return runDecision({
		db,
		failure: 'The approval could not be saved',
		statements: [
			prepareStatusChange({ db, submission, status: SUBMISSION_STATUSES.approved, note: null, dropsImage: true, now }),
			prepareGuardedLogEntry({ db, change: { ...change, action: LOG_ACTIONS.approve }, now }),
			preparePluginWrite({ db, submission, screenshotUrl, screenshotCopies, imageSize }),
			preparePluginWriteGuard({ db, id: submission.id }),
			prepareMemberLogEntry({
				db, change: { ...change, action: LOG_ACTIONS.makeAuthor }, condition: 'role = ?', values: [ROLES.member], now
			}),
			db.prepare('UPDATE users SET role = ?, updatedAt = ? WHERE id = ? AND role = ?')
				.bind(ROLES.author, now.toISOString(), memberId, ROLES.member)
		]
	});
};
