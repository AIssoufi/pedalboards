import { describe, expect, it } from 'vitest';

import { MAX_PREVIEW_DESCRIPTION_LENGTH } from '../constants.js';
import { buildPreviewDescription, buildPreviewTitle, cutAtWord } from './board-preview.js';

const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'c-autofilter', isOn: true }, { id: 'rkr-distortion', isOn: false }];
const BOARD = { name: 'Funky wah rig', description: '', pedals: CHAIN, author: { name: 'Léa Martin' } };

describe('cutAtWord', () => {
	it('keeps a text short enough whole', () => {
		expect(cutAtWord({ text: 'A gate, then a wah.', maxLength: 19 })).toBe('A gate, then a wah.');
	});

	it('cuts a long text at the last space, and marks the cut', () => {
		expect(cutAtWord({ text: 'A gate, then a wah.', maxLength: 12 })).toBe('A gate,…');
	});

	it('cuts a long word without a space where it must', () => {
		expect(cutAtWord({ text: 'abcdefghij', maxLength: 5 })).toBe('abcd…');
	});

	it('counts an emoji as one character, and never splits it', () => {
		expect(cutAtWord({ text: '🎸🎸🎸🎸', maxLength: 4 })).toBe('🎸🎸🎸🎸');
		expect(cutAtWord({ text: '🎸🎸🎸🎸🎸', maxLength: 4 })).toBe('🎸🎸🎸…');
	});

	it('gives an empty text as it is', () => {
		expect(cutAtWord({ text: '', maxLength: 4 })).toBe('');
	});
});

describe('buildPreviewTitle', () => {
	it('titles the page as the site does', () => {
		expect(buildPreviewTitle(BOARD)).toBe('Funky wah rig - Pedalboards');
	});
});

describe('buildPreviewDescription', () => {
	it('tells the chain and the author of a board without a description', () => {
		expect(buildPreviewDescription(BOARD)).toBe('A pedalboard of 3 pedals by Léa Martin, shared on Pedalboards.');
	});

	it.each([
		['one pedal', { pedals: [CHAIN[0]] }, 'A pedalboard of 1 pedal by Léa Martin, shared on Pedalboards.'],
		['no pedal', { pedals: [] }, 'An empty pedalboard by Léa Martin, shared on Pedalboards.'],
		['an author without a name', { author: { name: '' } }, 'A pedalboard of 3 pedals, shared on Pedalboards.'],
		['an author named with spaces', { author: { name: '  Léa \n Martin ' } }, 'A pedalboard of 3 pedals by Léa Martin, shared on Pedalboards.'],
		['a description of spaces', { description: ' \n ' }, 'A pedalboard of 3 pedals by Léa Martin, shared on Pedalboards.']
	])('tells a board with %s', (label, changes, expected) => {
		expect(buildPreviewDescription({ ...BOARD, ...changes })).toBe(expected);
	});

	it('gives the description of the board on one line', () => {
		expect(buildPreviewDescription({ ...BOARD, description: ' A gate first.\n\nThen a wah. ' })).toBe('A gate first. Then a wah.');
	});

	it(`cuts a description past ${MAX_PREVIEW_DESCRIPTION_LENGTH} characters`, () => {
		const description = 'wah '.repeat(100);

		const preview = buildPreviewDescription({ ...BOARD, description });

		expect([...preview].length).toBeLessThanOrEqual(MAX_PREVIEW_DESCRIPTION_LENGTH);
		expect(preview.endsWith('wah…')).toBe(true);
	});
});
