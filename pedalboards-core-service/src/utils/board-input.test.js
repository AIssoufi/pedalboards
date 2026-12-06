import { describe, expect, it } from 'vitest';

import {
	BOARD_SLUG_LENGTH,
	MAX_BOARD_DESCRIPTION_LENGTH,
	MAX_BOARD_NAME_LENGTH,
	MAX_BOARD_PEDALS,
	MAX_FAVOURITES,
	MAX_IMPORTED_BOARDS,
	MAX_PLUGIN_ID_LENGTH
} from '../constants.js';
import { InvalidInputError } from '../errors.js';
import {
	isBoardSlug,
	isPluginId,
	readBoardChanges,
	readBoardDescription,
	readBoardName,
	readBoardPedals,
	readBoardVisibility,
	readFavouriteIds,
	readImportedBoards,
	readNewBoard
} from './board-input.js';

const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'c-autofilter', isOn: false }];

/**
 * Builds a chain of distinct pedals.
 *
 * @param {number} count - Number of pedals.
 * @returns {Array<{ id: string, isOn: boolean }>} The chain.
 */
const buildChain = count => Array.from({ length: count }, (_, index) => ({ id: `plugin-${index}`, isOn: true }));

describe('isBoardSlug', () => {
	it.each(['k7mq2x9pa4re', 'abcdefghijkm', '23456789wxyz'])('accepts "%s"', slug => {
		expect(isBoardSlug(slug)).toBe(true);
	});

	it.each([
		['a slug too short', 'k7mq2x9pa4r'],
		['a slug too long', 'k7mq2x9pa4rez'],
		['capitals', 'K7MQ2X9PA4RE'],
		['a letter that reads alike, l', 'l7mq2x9pa4re'],
		['a digit that reads alike, 0', '07mq2x9pa4re'],
		['a slash', 'k7mq2x9pa4r/'],
		['a trailing line break', 'k7mq2x9pa4re\n'],
		['spaces', ' '.repeat(BOARD_SLUG_LENGTH)],
		['an empty text', ''],
		['a number', 123456789012],
		['null', null],
		['nothing', undefined]
	])('refuses %s', (label, slug) => {
		expect(isBoardSlug(slug)).toBe(false);
	});
});

describe('isPluginId', () => {
	it.each(['abgate', 'c-plate-versatile-plate-reverb', '5c0d2b8f', 'x'.repeat(MAX_PLUGIN_ID_LENGTH)])('accepts "%s"', id => {
		expect(isPluginId(id)).toBe(true);
	});

	it.each([
		['an empty text', ''],
		['spaces', '   '],
		['a text too long', 'x'.repeat(MAX_PLUGIN_ID_LENGTH + 1)],
		['a line break', 'ab\ngate'],
		['a number', 42],
		['null', null],
		['nothing', undefined]
	])('refuses %s', (label, id) => {
		expect(isPluginId(id)).toBe(false);
	});
});

describe('readBoardName', () => {
	it('keeps a name without its surrounding spaces', () => {
		expect(readBoardName('  Funky wah rig ')).toBe('Funky wah rig');
	});

	it(`accepts ${MAX_BOARD_NAME_LENGTH} characters, counted as the visitor sees them`, () => {
		const name = 'é'.repeat(MAX_BOARD_NAME_LENGTH - 1) + '🎸';

		expect(readBoardName(name)).toBe(name);
	});

	it.each([
		['an empty name', ''],
		['spaces only', '   '],
		['a name too long', 'x'.repeat(MAX_BOARD_NAME_LENGTH + 1)],
		['a line break', 'Funky\nrig'],
		['a number', 42],
		['nothing', undefined]
	])('refuses %s', (label, name) => {
		expect(() => readBoardName(name)).toThrow(InvalidInputError);
	});
});

describe('readBoardDescription', () => {
	it('keeps a description with its line breaks, without its surrounding spaces', () => {
		expect(readBoardDescription(' Wah first.\nThen the chorus. ')).toBe('Wah first.\nThen the chorus.');
	});

	it.each([['no description', undefined], ['an empty one', ''], ['spaces only', '  ']])('gives an empty text for %s', (label, value) => {
		expect(readBoardDescription(value)).toBe('');
	});

	it(`accepts ${MAX_BOARD_DESCRIPTION_LENGTH} characters`, () => {
		expect(readBoardDescription('x'.repeat(MAX_BOARD_DESCRIPTION_LENGTH))).toHaveLength(MAX_BOARD_DESCRIPTION_LENGTH);
	});

	it.each([
		['a description too long', 'x'.repeat(MAX_BOARD_DESCRIPTION_LENGTH + 1)],
		['a null character', 'Wah\u0000'],
		['a tab', 'Wah\tfirst'],
		['null', null],
		['a number', 3]
	])('refuses %s', (label, value) => {
		expect(() => readBoardDescription(value)).toThrow(InvalidInputError);
	});
});

describe('readBoardPedals', () => {
	it('keeps the id and the state of each pedal, in their order, without other fields', () => {
		expect(readBoardPedals([{ id: 'abgate', isOn: true, label: 'abGate' }, { id: 'c-autofilter', isOn: false }]))
			.toEqual(CHAIN);
	});

	it(`accepts an empty chain, and ${MAX_BOARD_PEDALS} pedals`, () => {
		expect(readBoardPedals([])).toEqual([]);
		expect(readBoardPedals(buildChain(MAX_BOARD_PEDALS))).toHaveLength(MAX_BOARD_PEDALS);
	});

	it.each([
		['too many pedals', buildChain(MAX_BOARD_PEDALS + 1)],
		['a pedal twice', [{ id: 'abgate', isOn: true }, { id: 'abgate', isOn: false }]],
		['a pedal without a state', [{ id: 'abgate' }]],
		['a state that is not a boolean', [{ id: 'abgate', isOn: 'yes' }]],
		['an empty id', [{ id: '', isOn: true }]],
		['a pedal that is not an object', ['abgate']],
		['a null pedal', [null]],
		['an object', { id: 'abgate', isOn: true }],
		['nothing', undefined]
	])('refuses %s', (label, pedals) => {
		expect(() => readBoardPedals(pedals)).toThrow(InvalidInputError);
	});
});

describe('readBoardVisibility', () => {
	it.each([true, false])('keeps %s', value => {
		expect(readBoardVisibility(value)).toBe(value);
	});

	it.each(['true', 1, null, undefined])('refuses %j', value => {
		expect(() => readBoardVisibility(value)).toThrow(InvalidInputError);
	});
});

describe('readNewBoard', () => {
	it('reads a pedalboard, private and without a description by default', () => {
		expect(readNewBoard({ name: ' Rig ', pedals: CHAIN })).toEqual({
			name: 'Rig', pedals: CHAIN, description: '', isPublic: false
		});
	});

	it('reads its description and its visibility when given', () => {
		expect(readNewBoard({ name: 'Rig', pedals: [], description: 'Wah', isPublic: true }))
			.toMatchObject({ description: 'Wah', isPublic: true });
	});

	it.each([
		['no name', { pedals: [] }],
		['no chain', { name: 'Rig' }],
		['an invalid visibility', { name: 'Rig', pedals: [], isPublic: 'yes' }],
		['no body', undefined]
	])('refuses %s', (label, body) => {
		expect(() => readNewBoard(body)).toThrow(InvalidInputError);
	});
});

describe('readBoardChanges', () => {
	it('keeps the fields given, without the others', () => {
		expect(readBoardChanges({ isPublic: true, slug: 'mine', userId: 'other' })).toEqual({ isPublic: true });
		expect(readBoardChanges({ name: 'Rig', pedals: CHAIN, description: '' }))
			.toEqual({ name: 'Rig', pedals: CHAIN, description: '' });
	});

	it.each([
		['no field', {}],
		['other fields only', { slug: 'mine' }],
		['an invalid name', { name: '' }],
		['an invalid chain', { pedals: 'abgate' }],
		['no body', null]
	])('refuses %s', (label, body) => {
		expect(() => readBoardChanges(body)).toThrow(InvalidInputError);
	});
});

describe('readImportedBoards', () => {
	it('reads the name and the chain of each pedalboard', () => {
		expect(readImportedBoards({ boards: [{ name: 'Rig', pedals: CHAIN, isPublic: true }] }))
			.toEqual([{ name: 'Rig', pedals: CHAIN }]);
	});

	it(`accepts ${MAX_IMPORTED_BOARDS} pedalboards`, () => {
		const boards = Array.from({ length: MAX_IMPORTED_BOARDS }, () => ({ name: 'Rig', pedals: [] }));

		expect(readImportedBoards({ boards })).toHaveLength(MAX_IMPORTED_BOARDS);
	});

	it.each([
		['an empty list', { boards: [] }],
		['too many pedalboards', { boards: Array.from({ length: MAX_IMPORTED_BOARDS + 1 }, () => ({ name: 'Rig', pedals: [] })) }],
		['an invalid pedalboard', { boards: [{ name: '', pedals: [] }] }],
		['a list that is not one', { boards: { name: 'Rig', pedals: [] } }],
		['no body', undefined]
	])('refuses %s', (label, body) => {
		expect(() => readImportedBoards(body)).toThrow(InvalidInputError);
	});
});

describe('readFavouriteIds', () => {
	it('keeps each id once, in its order', () => {
		expect(readFavouriteIds({ ids: ['abgate', 'mda-ambience', 'abgate'] })).toEqual(['abgate', 'mda-ambience']);
	});

	it(`accepts an empty list, and ${MAX_FAVOURITES} ids`, () => {
		expect(readFavouriteIds({ ids: [] })).toEqual([]);
		expect(readFavouriteIds({ ids: buildChain(MAX_FAVOURITES).map(pedal => pedal.id) })).toHaveLength(MAX_FAVOURITES);
	});

	it.each([
		['too many ids', { ids: buildChain(MAX_FAVOURITES + 1).map(pedal => pedal.id) }],
		['an invalid id', { ids: ['abgate', ''] }],
		['a list that is not one', { ids: 'abgate' }],
		['no body', undefined]
	])('refuses %s', (label, body) => {
		expect(() => readFavouriteIds(body)).toThrow(InvalidInputError);
	});
});
