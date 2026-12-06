// Tests of the pure helpers of src/db/members.js; src/routes/members.test.js runs its queries.
import { describe, expect, it } from 'vitest';

import { isMemberChange, isMemberColumnChange, toSearchPattern } from './members.js';

describe('toSearchPattern', () => {
	it('looks for the search anywhere in the text', () => {
		expect(toSearchPattern('lea')).toBe('%lea%');
	});

	it('takes the wildcards of LIKE and its escape as plain characters', () => {
		expect(toSearchPattern('100%_\\')).toBe('%100\\%\\_\\\\%');
	});

	it('matches everything for an empty search', () => {
		expect(toSearchPattern('')).toBe('%%');
	});
});

describe('isMemberColumnChange', () => {
	it.each([[{ role: 'author' }], [{ role: 'member' }], [{ status: 'suspended' }], [{ status: 'active' }]])(
		'accepts %j',
		(change) => {
			expect(isMemberColumnChange(change)).toBe(true);
		}
	);

	it.each([
		[{ role: 'owner' }],
		[{ role: 'author', status: 'active' }],
		[{ status: 'suspended', reason: 'Spam.' }],
		[{ name: 'Léa' }],
		[{ role: 'constructor' }],
		[{}],
		[[]],
		[null],
		['author']
	])('refuses %j', (change) => {
		expect(isMemberColumnChange(change)).toBe(false);
	});
});

describe('isMemberChange', () => {
	it.each([[{ role: 'author' }], [{ role: 'member' }], [{ status: 'suspended', reason: 'Spam.' }], [{ status: 'active' }]])(
		'accepts %j',
		(change) => {
			expect(isMemberChange(change)).toBe(true);
		}
	);

	it.each([
		[{ status: 'suspended' }],
		[{ status: 'suspended', reason: '  ' }],
		[{ status: 'suspended', reason: 42 }],
		[{ status: 'active', reason: 'Back.' }],
		[{ role: 'author', reason: 'Good.' }],
		[{ role: 'owner' }],
		[{ role: 'author', status: 'active' }],
		[{ name: 'Léa' }],
		[{ role: 'constructor' }],
		[{}],
		[[]],
		[null],
		['author']
	])('refuses %j', (change) => {
		expect(isMemberChange(change)).toBe(false);
	});
});
