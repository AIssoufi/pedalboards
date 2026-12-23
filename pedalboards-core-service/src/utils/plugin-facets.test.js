import { describe, expect, it } from 'vitest';

import { MAX_FACET_VALUE_LENGTH, MAX_FACET_VALUES, MAX_PLUGIN_IDS } from '../constants.js';
import { InvalidInputError } from '../errors.js';
import { parseFacetFilters, parseFacetValues, parsePluginIds } from './plugin-facets.js';

/** Distinct values, one per facet value allowed: `brand-0`, `brand-1`... */
const createValues = count => Array.from({ length: count }, (_, index) => `brand-${index}`);

/** Reads the values of the brand parameter */
const readBrands = value => parseFacetValues({ facet: 'brand', value });

describe('parseFacetValues', () => {
	it('reads one value', () => {
		expect(readBrands('MDA')).toEqual(['MDA']);
	});

	it('reads the values of a repeated parameter, in their order', () => {
		expect(readBrands(['MDA', 'Guitarix'])).toEqual(['MDA', 'Guitarix']);
	});

	it('gives no value when the parameter is missing', () => {
		expect(readBrands(undefined)).toEqual([]);
	});

	it('leaves out the empty values', () => {
		expect(readBrands('')).toEqual([]);
		expect(readBrands(['', 'MDA', ''])).toEqual(['MDA']);
	});

	it('leaves out a value given twice', () => {
		expect(readBrands(['MDA', 'TAP', 'MDA'])).toEqual(['MDA', 'TAP']);
	});

	it('keeps the spaces and the case of a value, which the query compares whatever the case', () => {
		expect(readBrands(['Pitch Shifter', 'mda'])).toEqual(['Pitch Shifter', 'mda']);
	});

	it.each([
		{ description: 'as many values as allowed', count: MAX_FACET_VALUES.brand },
		{ description: 'one value', count: 1 }
	])('reads $description', ({ count }) => {
		expect(readBrands(createValues(count))).toHaveLength(count);
	});

	it('refuses one value more than allowed', () => {
		expect(() => readBrands(createValues(MAX_FACET_VALUES.brand + 1))).toThrow(InvalidInputError);
	});

	it('takes as many systems as a plugin may run on, and refuses one more', () => {
		const systems = ['linux', 'windows', 'macos'];

		expect(parseFacetValues({ facet: 'system', value: systems })).toEqual(systems);
		expect(() => parseFacetValues({ facet: 'system', value: [...systems, 'haiku'] })).toThrow(InvalidInputError);
	});

	it('reads the longest value allowed, and refuses one character more', () => {
		const longest = 'a'.repeat(MAX_FACET_VALUE_LENGTH);

		expect(readBrands(longest)).toEqual([longest]);
		expect(() => readBrands(`${longest}a`)).toThrow(InvalidInputError);
	});

	it.each([
		['a number', 3],
		['null', null],
		['an object', { name: 'MDA' }],
		['an array holding an object', ['MDA', { name: 'TAP' }]],
		['a nested array', [['MDA']]]
	])('refuses %s', (_, value) => {
		expect(() => readBrands(value)).toThrow(InvalidInputError);
	});
});

describe('parseFacetFilters', () => {
	it('reads the brand, category and system parameters and ignores the others', () => {
		const query = {
			brand: ['MDA', 'Guitarix'],
			category: 'Reverb',
			system: 'windows',
			'filterby[name]': 'gate',
			page: '2',
			orderby: 'brand',
			categories: 'Delay',
			systems: 'linux'
		};

		expect(parseFacetFilters(query)).toEqual({
			brand: ['MDA', 'Guitarix'],
			category: ['Reverb'],
			system: ['windows']
		});
	});

	it('leaves out a facet without a value', () => {
		expect(parseFacetFilters({ brand: '', category: 'Reverb', system: '' })).toEqual({ category: ['Reverb'] });
	});

	it('gives no facet for a query without one', () => {
		expect(parseFacetFilters({})).toEqual({});
		expect(parseFacetFilters({ page: '1' })).toEqual({});
	});

	it('ignores the names of the Object prototype', () => {
		expect(parseFacetFilters({ __proto__: 'x', constructor: 'y', toString: 'z' })).toEqual({});
	});

	it.each(Object.entries(MAX_FACET_VALUES))('refuses the %s facet past %i values', (facet, maxCount) => {
		expect(parseFacetFilters({ [facet]: createValues(maxCount) })[facet]).toHaveLength(maxCount);
		expect(() => parseFacetFilters({ [facet]: createValues(maxCount + 1) })).toThrow(InvalidInputError);
	});
});

describe('parsePluginIds', () => {
	it('reads the ids of a repeated parameter, in their order, without empty or repeated ones', () => {
		expect(parsePluginIds(['abgate', '', 'mda-ambience', 'abgate'])).toEqual(['abgate', 'mda-ambience']);
	});

	it('reads one id, and none when the parameter is missing', () => {
		expect(parsePluginIds('abgate')).toEqual(['abgate']);
		expect(parsePluginIds(undefined)).toEqual([]);
	});

	it('reads as many ids as allowed, more than the values of a facet, and refuses one more', () => {
		expect(parsePluginIds(createValues(MAX_PLUGIN_IDS))).toHaveLength(MAX_PLUGIN_IDS);
		expect(MAX_PLUGIN_IDS).toBeGreaterThan(MAX_FACET_VALUES.brand);
		expect(() => parsePluginIds(createValues(MAX_PLUGIN_IDS + 1))).toThrow(InvalidInputError);
	});

	it.each([
		['an id too long', 'a'.repeat(MAX_FACET_VALUE_LENGTH + 1)],
		['a number', 3],
		['an object', { id: 'abgate' }]
	])('refuses %s', (_, value) => {
		expect(() => parsePluginIds(value)).toThrow(InvalidInputError);
	});
});
