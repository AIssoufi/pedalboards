// Reading of what the owner sends to the review, members and hidden boards routes of the admin
// (#298, #334, #333): the tab of the queue, a decision with its note, a search of the members, a
// change of a member with the reason of a suspension, and the hiding of a board with its reason.
// Each reader throws an InvalidInputError, which the API answers with a 400.
import {
	ACCOUNT_STATUSES,
	DECISIONS,
	DECISIONS_WITH_NOTE,
	MAX_DECISION_NOTE_LENGTH,
	MAX_HIDING_REASON_LENGTH,
	MAX_MEMBER_QUERY_LENGTH,
	MAX_SUSPENSION_REASON_LENGTH,
	SUBMISSION_STATUSES
} from '../constants.js';
import { isMemberColumnChange } from '../db/members.js';
import { InvalidInputError } from '../errors.js';

/** Control characters, which a note keeps only as line breaks and tabs */
const NOTE_CONTROL_CHARACTERS = /(?![\n\r\t])\p{Cc}/u;

/** Control characters of a search */
const QUERY_CONTROL_CHARACTERS = /\p{Cc}/u;

/**
 * A decision of the owner, once read.
 *
 * @typedef {Object} DecisionInput
 * @property {'approve' | 'ask_changes' | 'reject'} decision - What the owner decided.
 * @property {string | null} note - Their note, null for an approval.
 * @property {string} updatedAt - Date of the version of the proposal that they reviewed.
 */

/**
 * Counts the characters of a text, an emoji as one.
 *
 * @param {string} text - The text.
 * @returns {number} Its length in characters.
 */
const countCharacters = text => [...text].length;

/**
 * Reads the tab of the review queue.
 *
 * @param {unknown} value - The `status` of the query, if any.
 * @returns {string} One of SUBMISSION_STATUSES: pending when the query gives none.
 * @throws {InvalidInputError} When it names no status.
 */
export const readQueueStatus = (value) => {
	if (value === undefined) {
		return SUBMISSION_STATUSES.pending;
	}
	if (!Object.values(SUBMISSION_STATUSES).includes(value)) {
		throw new InvalidInputError('The status is one of pending, changes_requested, approved and rejected');
	}
	return value;
};

/**
 * Reads the note of a decision.
 *
 * @param {unknown} value - The note sent.
 * @returns {string} The note, trimmed.
 * @throws {InvalidInputError} When it is missing, empty, too long or holds a control character.
 */
const readNote = (value) => {
	const note = typeof value === 'string' ? value.trim() : '';
	if (note === '') {
		throw new InvalidInputError('Asking for changes or rejecting needs a note for the author');
	}
	if (countCharacters(note) > MAX_DECISION_NOTE_LENGTH) {
		throw new InvalidInputError(`A note holds up to ${MAX_DECISION_NOTE_LENGTH} characters`);
	}
	if (NOTE_CONTROL_CHARACTERS.test(note)) {
		throw new InvalidInputError('A note holds no control character');
	}
	return note;
};

/**
 * Reads a decision on a proposal: approve, ask for changes or reject, with a note for the last two,
 * and the date of the version reviewed, so that a version sent in between is not decided blind.
 *
 * @param {unknown} body - JSON body of the request, or the text fields of its multipart form.
 * @returns {DecisionInput} The decision.
 * @throws {InvalidInputError} When the decision, its note or the date is missing or invalid.
 */
export const readDecision = (body) => {
	const { decision, note, updatedAt } = body ?? {};
	if (!Object.values(DECISIONS).includes(decision)) {
		throw new InvalidInputError('The decision is one of approve, ask_changes and reject');
	}
	const isDate = typeof updatedAt === 'string' && updatedAt !== '';
	if (!isDate) {
		throw new InvalidInputError('A decision names the date of the version reviewed');
	}
	const needsNote = DECISIONS_WITH_NOTE.includes(decision);
	return { decision, note: needsNote ? readNote(note) : null, updatedAt };
};

/**
 * Reads a search of the members.
 *
 * @param {unknown} value - The `query` of the query string, if any.
 * @returns {string} The search, trimmed; empty for every member.
 * @throws {InvalidInputError} When it is not a text, is too long or holds a control character.
 */
export const readMemberQuery = (value) => {
	if (value === undefined) {
		return '';
	}
	if (typeof value !== 'string') {
		throw new InvalidInputError('The search is one text');
	}
	const query = value.trim();
	if (countCharacters(query) > MAX_MEMBER_QUERY_LENGTH) {
		throw new InvalidInputError(`A search holds up to ${MAX_MEMBER_QUERY_LENGTH} characters`);
	}
	if (QUERY_CONTROL_CHARACTERS.test(query)) {
		throw new InvalidInputError('A search holds no control character');
	}
	return query;
};

/**
 * Reads the reason of a restriction that the owner sends to the member it concerns: the hiding of
 * a pedalboard, or the suspension of an account.
 *
 * @param {Object} params
 * @param {unknown} params.value - The reason sent.
 * @param {string} params.missingMessage - Message of a missing or empty reason.
 * @param {number} params.maxLength - Most characters of the reason.
 * @returns {string} The reason, trimmed.
 * @throws {InvalidInputError} When it is missing, empty, too long or holds a control character.
 */
const readReason = ({ value, missingMessage, maxLength }) => {
	const reason = typeof value === 'string' ? value.trim() : '';
	if (reason === '') {
		throw new InvalidInputError(missingMessage);
	}
	if (countCharacters(reason) > maxLength) {
		throw new InvalidInputError(`A reason holds up to ${maxLength} characters`);
	}
	if (NOTE_CONTROL_CHARACTERS.test(reason)) {
		throw new InvalidInputError('A reason holds no control character');
	}
	return reason;
};

/**
 * Reads a change of a member: a role (member or author) or a status (active or suspended). A
 * suspension needs the reason that the member reads in its email; no other change takes one.
 *
 * @param {unknown} body - JSON body of the request, such as `{ status: 'suspended', reason }`.
 * @returns {import('../db/members.js').MemberChange} The change, with the reason trimmed.
 * @throws {InvalidInputError} When it holds anything else, both, a reason it does not take, or a
 *   suspension without a valid reason.
 */
export const readMemberChange = (body) => {
	const isObject = body !== null && typeof body === 'object' && !Array.isArray(body);
	const { reason, ...change } = isObject ? body : {};
	if (!isObject || !isMemberColumnChange(change)) {
		throw new InvalidInputError('A change sets either a role, member or author, or a status, active or suspended');
	}
	if (change.status !== ACCOUNT_STATUSES.suspended) {
		if (reason !== undefined) {
			throw new InvalidInputError('Only a suspension takes a reason');
		}
		return change;
	}
	return {
		...change,
		reason: readReason({
			value: reason,
			missingMessage: 'Suspending a member needs a reason, which they read by email',
			maxLength: MAX_SUSPENSION_REASON_LENGTH
		})
	};
};

/**
 * Reads the reason for hiding a pedalboard, which its author reads.
 *
 * @param {unknown} value - The reason sent.
 * @returns {string} The reason, trimmed.
 * @throws {InvalidInputError} When it is missing, empty, too long or holds a control character.
 */
const readHidingReason = value => readReason({
	value,
	missingMessage: 'Hiding a pedalboard needs a reason for its author',
	maxLength: MAX_HIDING_REASON_LENGTH
});

/**
 * Reads a change of a public pedalboard: hide it, with a reason, or show it again.
 *
 * @param {unknown} body - JSON body of the request, `{ isHidden, reason }`.
 * @returns {import('../db/boards.js').BoardHiding} The change, without a reason to show it again.
 * @throws {InvalidInputError} When `isHidden` is not a boolean, or hiding it lacks a valid reason.
 */
export const readBoardHiding = (body) => {
	const { isHidden, reason } = body ?? {};
	if (typeof isHidden !== 'boolean') {
		throw new InvalidInputError('A change of a pedalboard sets isHidden, true or false');
	}
	return isHidden ? { isHidden, reason: readHidingReason(reason) } : { isHidden };
};
