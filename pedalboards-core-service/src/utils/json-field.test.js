import { describe, expect, it } from 'vitest';

import { InvalidInputError } from '../errors.js';
import { isPlainObject, parseJsonField } from './json-field.js';

describe('parseJsonField', () => {
	it('parses a JSON value', () => {
		expect(parseJsonField('{"name":"MDA"}')).toEqual({ name: 'MDA' });
	});

	it.each(['{', '', 'undefined', undefined])('refuses %j', value => {
		expect(() => parseJsonField(value)).toThrow(InvalidInputError);
	});
});

describe('isPlainObject', () => {
	it.each([{}, { name: 'MDA' }])('accepts %j', value => {
		expect(isPlainObject(value)).toBe(true);
	});

	it.each([null, undefined, [], 'MDA', 1])('refuses %j', value => {
		expect(isPlainObject(value)).toBe(false);
	});
});
