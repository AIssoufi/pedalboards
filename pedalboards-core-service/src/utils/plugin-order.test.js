import { describe, expect, it } from 'vitest';

import { DEFAULT_PLUGIN_ORDER, PLUGIN_ORDERS } from '../constants.js';
import { InvalidInputError } from '../errors.js';
import { isPluginOrder, parsePluginOrder } from './plugin-order.js';

// Values that name no order: a wrong case, spaces, another field, the names of the Object prototype
const BAD_ORDERS = ['LABEL', ' label', 'label ', 'name', 'label desc', '-label', '__proto__', 'constructor', 'toString'];

describe('isPluginOrder', () => {
	it.each(Object.keys(PLUGIN_ORDERS))('accepts "%s"', order => {
		expect(isPluginOrder(order)).toBe(true);
	});

	it.each([...BAD_ORDERS, '', undefined, null, 1, ['label'], {}])('refuses %j', value => {
		expect(isPluginOrder(value)).toBe(false);
	});
});

describe('parsePluginOrder', () => {
	it.each(['label', 'label-desc', 'brand', 'category'])('reads "%s"', order => {
		expect(parsePluginOrder(order)).toBe(order);
	});

	it('gives the order by label when the parameter is missing or empty', () => {
		expect(DEFAULT_PLUGIN_ORDER).toBe('label');
		expect(parsePluginOrder(undefined)).toBe(DEFAULT_PLUGIN_ORDER);
		expect(parsePluginOrder('')).toBe(DEFAULT_PLUGIN_ORDER);
	});

	it.each(BAD_ORDERS)('refuses "%s"', value => {
		expect(() => parsePluginOrder(value)).toThrow(InvalidInputError);
	});

	it('refuses a repeated parameter', () => {
		expect(() => parsePluginOrder(['label', 'brand'])).toThrow(InvalidInputError);
		expect(() => parsePluginOrder(['label'])).toThrow(InvalidInputError);
	});

	it.each([null, 1, {}])('refuses %j', value => {
		expect(() => parsePluginOrder(value)).toThrow(InvalidInputError);
	});
});
