import { describe, expect, it } from 'vitest';

import { InvalidInputError } from '../errors.js';
import { parseImageDimension, readImageSize } from './image-size.js';

describe('parseImageDimension', () => {
	it.each([
		['digits of a form', '430', 430],
		['a number of a JSON body', 430, 430],
		['the smallest side', '1', 1],
		['the smallest side as a number', 1, 1],
		['digits with leading zeros', '0261', 261],
		['the largest whole number held exactly', String(Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER]
	])('reads %s', (_case, value, expected) => {
		expect(parseImageDimension(value)).toBe(expected);
	});

	it.each([
		['0', '0'],
		['0 as a number', 0],
		['a negative number', -430],
		['a negative text', '-430'],
		['a fraction', 430.5],
		['a fraction in a text', '430.5'],
		['an exponent', '4e2'],
		['spaces around the digits', ' 430 '],
		['an empty text', ''],
		['a word', 'wide'],
		['a number past the safe integers', Number.MAX_SAFE_INTEGER + 1],
		['digits past the safe integers', '9007199254740993'],
		['NaN', Number.NaN],
		['Infinity', Number.POSITIVE_INFINITY],
		['null', null],
		['undefined', undefined],
		['a boolean', true],
		['a list', [430]],
		['an object', { width: 430 }]
	])('refuses %s', (_case, value) => {
		expect(() => parseImageDimension(value)).toThrow(InvalidInputError);
	});
});

describe('readImageSize', () => {
	it('reads the size of a new image from the fields of a form', () => {
		expect(readImageSize({ body: { imageWidth: '261', imageHeight: '430' }, hasImage: true }))
			.toEqual({ imageWidth: 261, imageHeight: 430 });
	});

	it('reads the size of a new image from a JSON body', () => {
		expect(readImageSize({ body: { imageWidth: 985, imageHeight: 161 }, hasImage: true }))
			.toEqual({ imageWidth: 985, imageHeight: 161 });
	});

	it('empties the size of a new image whose form gives none, since the former one no longer holds', () => {
		expect(readImageSize({ body: { name: 'Gate' }, hasImage: true })).toEqual({ imageWidth: null, imageHeight: null });
	});

	it('gives a size of its own to each image without one', () => {
		const first = readImageSize({ body: {}, hasImage: true });
		first.imageWidth = 10;

		expect(readImageSize({ body: {}, hasImage: true })).toEqual({ imageWidth: null, imageHeight: null });
	});

	it.each([undefined, null, {}, { label: 'Gate' }])('keeps the former size without an image, for the body %j', body => {
		expect(readImageSize({ body, hasImage: false })).toEqual({});
	});

	it('keeps the former size when called without parameters', () => {
		expect(readImageSize()).toEqual({});
	});

	it.each([
		['a whole size', { imageWidth: '261', imageHeight: '430' }],
		['a width alone', { imageWidth: '261' }],
		['an invalid size', { imageWidth: 'wide', imageHeight: '0' }]
	])('refuses %s without an image', (_case, body) => {
		expect(() => readImageSize({ body, hasImage: false })).toThrow('An image size without an image');
	});

	it.each([
		['a width alone', { imageWidth: '261' }],
		['a height alone', { imageHeight: '430' }]
	])('refuses %s', (_case, body) => {
		expect(() => readImageSize({ body, hasImage: true })).toThrow('The image size needs its width and its height');
	});

	it.each([
		['a width of 0', { imageWidth: '0', imageHeight: '430' }],
		['a negative height', { imageWidth: 261, imageHeight: -430 }],
		['a fractional width', { imageWidth: 261.5, imageHeight: 430 }],
		['an empty height', { imageWidth: '261', imageHeight: '' }],
		['a null width', { imageWidth: null, imageHeight: 430 }],
		['a width in words', { imageWidth: 'wide', imageHeight: '430' }]
	])('refuses %s', (_case, body) => {
		expect(() => readImageSize({ body, hasImage: true })).toThrow(InvalidInputError);
	});
});
