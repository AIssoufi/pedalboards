import { describe, expect, it } from 'vitest';

import { MAX_DECISION_NOTE_LENGTH, MAX_MEMBER_QUERY_LENGTH } from '../constants.js';
import { InvalidInputError } from '../errors.js';
import {
	readDecision, readMemberChange, readMemberQuery, readQueueStatus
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
		[{ status: 'suspended' }],
		[{ status: 'active' }]
	])('reads %j', (change) => {
		expect(readMemberChange(change)).toEqual(change);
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
