import { describe, expect, it } from 'vitest';

import {
	MAX_DECISION_NOTE_LENGTH, MAX_HIDING_REASON_LENGTH, MAX_MEMBER_QUERY_LENGTH, MAX_SUSPENSION_REASON_LENGTH
} from '../constants.js';
import { InvalidInputError } from '../errors.js';
import {
	readBoardHiding, readDecision, readMemberChange, readMemberQuery, readQueueStatus
} from './review-input.js';

const UPDATED_AT = '2026-12-06T10:00:00.000Z';

describe('readQueueStatus', () => {
	it('opens the pending tab by default', () => {
		expect(readQueueStatus(undefined)).toBe('pending');
	});

	it.each(['pending', 'changes_requested', 'approved', 'rejected'])('reads the tab %s', (status) => {
		expect(readQueueStatus(status)).toBe(status);
	});

	it.each(['', 'Pending', 'deleted', ['pending'], 1])('refuses %j', (status) => {
		expect(() => readQueueStatus(status)).toThrow(InvalidInputError);
	});
});

describe('readDecision', () => {
	it('reads an approval without its note', () => {
		expect(readDecision({ decision: 'approve', note: 'Thanks!', updatedAt: UPDATED_AT }))
			.toEqual({ decision: 'approve', note: null, updatedAt: UPDATED_AT });
	});

	it.each(['ask_changes', 'reject'])('reads %s with its note, trimmed', (decision) => {
		expect(readDecision({ decision, note: '  Add the Mix control.\nThanks  ', updatedAt: UPDATED_AT }))
			.toEqual({ decision, note: 'Add the Mix control.\nThanks', updatedAt: UPDATED_AT });
	});

	it.each([undefined, '', '   ', 42])('refuses a request for changes with the note %j', (note) => {
		expect(() => readDecision({ decision: 'ask_changes', note, updatedAt: UPDATED_AT })).toThrow(/needs a note/);
	});

	it('accepts a note at the longest, an emoji as one character', () => {
		const note = '🎸'.repeat(MAX_DECISION_NOTE_LENGTH);

		expect(readDecision({ decision: 'reject', note, updatedAt: UPDATED_AT }).note).toBe(note);
	});

	it('refuses a note too long', () => {
		const note = 'a'.repeat(MAX_DECISION_NOTE_LENGTH + 1);

		expect(() => readDecision({ decision: 'reject', note, updatedAt: UPDATED_AT })).toThrow(/up to 1000/);
	});

	it('refuses a note with a control character', () => {
		expect(() => readDecision({ decision: 'reject', note: 'No\u0007', updatedAt: UPDATED_AT })).toThrow(/control/);
	});

	it.each([undefined, 'publish', 'APPROVE', ['approve']])('refuses the decision %j', (decision) => {
		expect(() => readDecision({ decision, updatedAt: UPDATED_AT })).toThrow(/one of approve/);
	});

	it.each([undefined, '', 1700000000000])('refuses the version date %j', (updatedAt) => {
		expect(() => readDecision({ decision: 'approve', updatedAt })).toThrow(/date of the version/);
	});

	it.each([undefined, null, 'approve'])('refuses the body %j', (body) => {
		expect(() => readDecision(body)).toThrow(InvalidInputError);
	});
});

describe('readMemberQuery', () => {
	it('lists every member without a search', () => {
		expect(readMemberQuery(undefined)).toBe('');
	});

	it('trims the search', () => {
		expect(readMemberQuery('  Léa ')).toBe('Léa');
	});

	it('accepts a search at the longest', () => {
		const query = 'a'.repeat(MAX_MEMBER_QUERY_LENGTH);

		expect(readMemberQuery(query)).toBe(query);
	});

	it.each([
		['too long', 'a'.repeat(MAX_MEMBER_QUERY_LENGTH + 1)],
		['repeated', ['lea', 'tom']],
		['with a control character', 'lea\u0000']
	])('refuses a search %s', (label, query) => {
		expect(() => readMemberQuery(query)).toThrow(InvalidInputError);
	});
});

describe('readMemberChange', () => {
	it.each([
		[{ role: 'author' }],
		[{ role: 'member' }],
		[{ status: 'active' }]
	])('reads %j', (change) => {
		expect(readMemberChange(change)).toEqual(change);
	});

	it('reads a suspension with its reason, trimmed, over several lines', () => {
		expect(readMemberChange({ status: 'suspended', reason: '  Spam.\nAgain.  ' })).toEqual({ status: 'suspended', reason: 'Spam.\nAgain.' });
	});

	it('takes a reason as long as the limit, emoji counted as one', () => {
		const reason = '🎸'.repeat(MAX_SUSPENSION_REASON_LENGTH);

		expect(readMemberChange({ status: 'suspended', reason })).toEqual({ status: 'suspended', reason });
	});

	it.each([
		['without a reason', { status: 'suspended' }, 'Suspending a member needs a reason, which they read by email'],
		['with an empty reason', { status: 'suspended', reason: '' }, 'Suspending a member needs a reason, which they read by email'],
		['with a blank reason', { status: 'suspended', reason: ' \n ' }, 'Suspending a member needs a reason, which they read by email'],
		['with a reason that is not a text', { status: 'suspended', reason: ['Spam.'] }, 'Suspending a member needs a reason, which they read by email'],
		['with a reason too long', { status: 'suspended', reason: 'a'.repeat(MAX_SUSPENSION_REASON_LENGTH + 1) }, 'A reason holds up to 500 characters'],
		['with a control character', { status: 'suspended', reason: 'Spam\u0000' }, 'A reason holds no control character']
	])('refuses a suspension %s', (label, change, message) => {
		expect(() => readMemberChange(change)).toThrow(new InvalidInputError(message));
	});

	it.each([
		['a restoration', { status: 'active', reason: 'Back.' }],
		['a role', { role: 'author', reason: 'Good plugins.' }],
		['a role, even with an empty reason', { role: 'member', reason: '' }]
	])('refuses a reason with %s', (label, change) => {
		expect(() => readMemberChange(change)).toThrow(new InvalidInputError('Only a suspension takes a reason'));
	});

	it('names the change before the reason when the change is wrong', () => {
		expect(() => readMemberChange({ status: 'banned' })).toThrow(/either a role/);
	});

	it.each([
		['the owner role', { role: 'owner' }],
		['a role and a status', { role: 'author', status: 'active' }],
		['an unknown column', { email: 'a@example.com' }],
		['an unknown status', { status: 'banned' }],
		['an empty change', {}],
		['a list', [{ role: 'author' }]],
		['null', null],
		['an inherited column', { toString: 'x' }]
	])('refuses %s', (label, change) => {
		expect(() => readMemberChange(change)).toThrow(InvalidInputError);
	});
});

describe('readBoardHiding', () => {
	it('reads the hiding of a board with its reason, trimmed, over several lines', () => {
		expect(readBoardHiding({ isHidden: true, reason: '  Spam.\nAgain.  ' })).toEqual({ isHidden: true, reason: 'Spam.\nAgain.' });
	});

	it('reads showing a board again without a reason, and drops any reason sent', () => {
		expect(readBoardHiding({ isHidden: false, reason: 'ignored' })).toEqual({ isHidden: false });
	});

	it(`takes a reason of ${MAX_HIDING_REASON_LENGTH} characters, an emoji as one`, () => {
		const reason = '🎸'.repeat(MAX_HIDING_REASON_LENGTH);

		expect(readBoardHiding({ isHidden: true, reason }).reason).toBe(reason);
	});

	it.each([
		['no reason', { isHidden: true }],
		['an empty reason', { isHidden: true, reason: '' }],
		['a reason of spaces', { isHidden: true, reason: ' \n ' }],
		['a reason that is not a text', { isHidden: true, reason: ['Spam'] }],
		['a reason too long', { isHidden: true, reason: 'x'.repeat(MAX_HIDING_REASON_LENGTH + 1) }],
		['a reason with a control character', { isHidden: true, reason: `Spam${String.fromCharCode(7)}` }],
		['no isHidden', { reason: 'Spam' }],
		['an isHidden written as text', { isHidden: 'false' }],
		['an isHidden of 1', { isHidden: 1, reason: 'Spam' }],
		['null', null],
		['no body', undefined]
	])('refuses %s', (label, body) => {
		expect(() => readBoardHiding(body)).toThrow(InvalidInputError);
	});
});
