import { describe, expect, it } from 'vitest';

import { MAX_DISPLAY_NAME_LENGTH } from '../constants.js';
import { InvalidInputError } from '../errors.js';
import { checkDeleteConfirmation, readDisplayName } from './me.js';

describe('readDisplayName', () => {
	it('keeps a name without its surrounding spaces', () => {
		expect(readDisplayName({ name: '  Léa Martin ' })).toBe('Léa Martin');
	});

	it(`accepts ${MAX_DISPLAY_NAME_LENGTH} characters, counted as the visitor sees them`, () => {
		const name = 'é'.repeat(MAX_DISPLAY_NAME_LENGTH - 1) + '🎸';

		expect(readDisplayName({ name })).toBe(name);
	});

	it.each([
		['an empty name', { name: '' }],
		['spaces only', { name: '   ' }],
		['a name too long', { name: 'x'.repeat(MAX_DISPLAY_NAME_LENGTH + 1) }],
		['a line break', { name: 'Léa\nMartin' }],
		['a null character', { name: 'Léa\u0000' }],
		['a number', { name: 42 }],
		['an array', { name: ['Léa'] }],
		['no name', {}],
		['no body', undefined],
		['a null body', null]
	])('refuses %s', (label, body) => {
		expect(() => readDisplayName(body)).toThrow(InvalidInputError);
	});
});

describe('checkDeleteConfirmation', () => {
	it('lets the word DELETE through', () => {
		expect(() => checkDeleteConfirmation({ confirmation: 'DELETE' })).not.toThrow();
	});

	it.each([
		['the word in lower case', { confirmation: 'delete' }],
		['the word with spaces', { confirmation: ' DELETE ' }],
		['the word in a list', { confirmation: ['DELETE'] }],
		['an empty body', {}],
		['a null body', null],
		['no body', undefined]
	])('refuses %s', (label, body) => {
		expect(() => checkDeleteConfirmation(body)).toThrow(InvalidInputError);
	});
});
