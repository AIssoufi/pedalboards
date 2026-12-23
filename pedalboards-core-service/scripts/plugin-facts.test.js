import { describe, expect, it } from 'vitest';

import facts from '../data/plugin-facts.json';
import plugins from '../data/plugins.json';
import { findFactProblems, isCalendarDay, isWebAddress } from './plugin-facts.js';

const PROOF = { url: 'https://example.org/gate', readOn: '2026-12-23', quote: 'Gate for Linux' };
const PLUGINS = [{ name: 'Gate' }];
const ENTRY = {
	name: 'Gate',
	officialUrl: 'https://example.org/gate',
	systems: { linux: ['lv2'] },
	price: 'free',
	licence: 'GPL-3.0-or-later',
	package: null,
	proofs: { officialUrl: [PROOF], systems: { linux: [PROOF] }, price: [PROOF], licence: [PROOF] },
	unknown: { package: 'Comes alone.' }
};

/** Finds the problems of the entry above with some of its keys replaced */
const findProblemsWith = changes => findFactProblems({ facts: [{ ...ENTRY, ...changes }], plugins: PLUGINS });

/** Finds the problems of the entry above with some of its proofs replaced */
const findProblemsWithProofs = proofs => findProblemsWith({ proofs: { ...ENTRY.proofs, ...proofs } });

describe('data/plugin-facts.json', () => {
	it('holds one complete entry for each plugin of the catalogue, and no other', () => {
		expect(findFactProblems({ facts, plugins })).toEqual([]);
		expect(facts).toHaveLength(plugins.length);
	});
});

describe('isWebAddress', () => {
	it.each(['http://quitte.de/dsp/caps.html#Plate', 'https://guitarix.org/'])('accepts %s', address => {
		expect(isWebAddress(address)).toBe(true);
	});

	it.each(['ftp://example.org', 'javascript:alert(1)', 'example.org', 'urn:maxgen:WOV_gendsp', '', null, undefined, 3])(
		'refuses %s',
		address => {
			expect(isWebAddress(address)).toBe(false);
		}
	);
});

describe('isCalendarDay', () => {
	it.each(['2026-12-23', '2028-02-29'])('accepts %s', day => {
		expect(isCalendarDay(day)).toBe(true);
	});

	it.each(['2026-02-30', '2026-13-01', '23/12/2026', '2026-12-23T10:00:00Z', '', null, undefined, 20261223])(
		'refuses %s',
		day => {
			expect(isCalendarDay(day)).toBe(false);
		}
	);
});

describe('findFactProblems', () => {
	it('finds nothing in a complete entry', () => {
		expect(findProblemsWith({})).toEqual([]);
	});

	it('finds a plugin without an entry', () => {
		expect(findFactProblems({ facts: [], plugins: PLUGINS })).toEqual(['Gate: has no entry']);
	});

	it('finds an entry of no plugin, one that comes twice and one that is not an object', () => {
		const wrongFacts = [ENTRY, ENTRY, { ...ENTRY, name: 'Reverb' }, null];

		expect(findFactProblems({ facts: wrongFacts, plugins: PLUGINS })).toEqual([
			'an entry is not an object',
			'Gate: comes twice',
			'Reverb: is not a plugin of the catalogue'
		]);
	});

	it.each(['officialUrl', 'systems', 'price', 'licence', 'package'])('finds that %s is missing', field => {
		expect(findProblemsWith({ [field]: undefined })).toEqual([`Gate: ${field} is missing`]);
	});

	it.each([
		['officialUrl', 'ftp://example.org/gate'],
		['officialUrl', 'example.org'],
		['price', '19 EUR'],
		['price', 0],
		['licence', ' ']
	])('refuses the %s %s', (field, value) => {
		expect(findProblemsWith({ [field]: value })).toEqual([`Gate: ${field} has a value that is not allowed`]);
	});

	it('finds a filled value without a proof', () => {
		expect(findProblemsWithProofs({ price: undefined })).toEqual(['Gate: price has no complete proof']);
		expect(findProblemsWithProofs({ price: [] })).toEqual(['Gate: price has no complete proof']);
		expect(findProblemsWith({ proofs: undefined })).toHaveLength(4);
	});

	it.each([
		{ url: 'example.org' },
		{ url: undefined },
		{ readOn: 'yesterday' },
		{ readOn: undefined },
		{ quote: '' },
		{ quote: undefined }
	])('refuses a proof with %o', change => {
		expect(findProblemsWithProofs({ licence: [PROOF, { ...PROOF, ...change }] })).toEqual([
			'Gate: licence has no complete proof'
		]);
	});

	it('finds a system out of the list, even with a proof', () => {
		const systems = { linux: ['lv2'], freebsd: ['lv2'] };
		const proofs = { ...ENTRY.proofs, systems: { linux: [PROOF], freebsd: [PROOF] } };

		expect(findProblemsWith({ systems, proofs })).toEqual(['Gate: freebsd is not a system of the list']);
	});

	it('finds a system without its own proof, and a proof of a system that is not listed', () => {
		expect(findProblemsWithProofs({ systems: { windows: [PROOF] } })).toEqual([
			'Gate: linux has no complete proof',
			'Gate: windows has a proof but is not listed'
		]);
	});

	it.each([[[]], [['aax']], [['lv2', 'lv2']], ['lv2'], [null]])('refuses the formats %o', formats => {
		expect(findProblemsWith({ systems: { linux: formats } })).toEqual([
			'Gate: the formats on linux are not formats of the list'
		]);
	});

	it.each([[{}], [['linux']], ['linux']])('refuses the systems %o', systems => {
		expect(findProblemsWith({ systems })).toEqual(['Gate: systems is not a list of systems with their formats']);
	});

	it('finds an unknown value without a reason, or with a proof', () => {
		expect(findProblemsWith({ unknown: {} })).toEqual(['Gate: package is null without a reason']);
		expect(findProblemsWithProofs({ package: [PROOF] })).toEqual(['Gate: package is null but has a proof']);
	});

	it('finds a filled value that also has a reason to be unknown', () => {
		expect(findProblemsWith({ unknown: { ...ENTRY.unknown, price: 'Not read.' } })).toEqual([
			'Gate: price is filled but has a reason to be unknown'
		]);
	});
});
