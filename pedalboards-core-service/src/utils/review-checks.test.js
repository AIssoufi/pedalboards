import { describe, expect, it } from 'vitest';

import { MAX_PLUGIN_IMAGE_BYTES } from '../constants.js';
import {
	CHECK_STATUSES, countFailedChecks, isValidControl, toReviewChecks
} from './review-checks.js';

const AUTHOR_ID = 'author-1';
const CONTROL = { name: 'Bits', default: 8, min: 1, max: 16 };
const PLUGIN = { _id: 'lm-bitcrusher', name: 'LM Bitcrusher', controlPorts: [CONTROL] };
const PNG = { type: 'image/png', size: 612 * 1024 };

const NEW_PROPOSAL = {
	id: 'submission-1', kind: 'new', pluginId: 'lm-octaver', fields: { name: 'LM Octaver', controlPorts: [CONTROL] }, hasImage: true
};
const UPDATE_PROPOSAL = {
	id: 'submission-2', kind: 'update', pluginId: 'lm-bitcrusher', fields: { description: 'Crushes.' }, hasImage: false
};

// Status of each check, by id
const toStatuses = checks => Object.fromEntries(checks.map(({ id, status }) => [id, status]));

describe('isValidControl', () => {
	it.each([
		[CONTROL],
		[{ name: 'Mix', default: 0, min: 0, max: 0 }],
		[{ name: 'Gain', default: -3, min: -12, max: 0 }]
	])('accepts %j', (control) => {
		expect(isValidControl(control)).toBe(true);
	});

	it.each([
		['no name', { default: 1, min: 0, max: 2 }],
		['a blank name', { name: '  ', default: 1, min: 0, max: 2 }],
		['a default under the min', { name: 'A', default: -1, min: 0, max: 2 }],
		['a default over the max', { name: 'A', default: 3, min: 0, max: 2 }],
		['a text number', { name: 'A', default: '1', min: 0, max: 2 }],
		['an infinite max', { name: 'A', default: 1, min: 0, max: Infinity }],
		['null', null],
		['a text', 'Bits']
	])('refuses a control with %s', (label, control) => {
		expect(isValidControl(control)).toBe(false);
	});
});

describe('toReviewChecks', () => {
	it('passes a new plugin with a free id, valid controls and a picture, without an author check', () => {
		const checks = toReviewChecks({ submission: NEW_PROPOSAL, authorId: AUTHOR_ID, image: PNG });

		expect(checks).toEqual([
			{ id: 'controls', status: 'pass' },
			{ id: 'id', status: 'pass', pluginId: 'lm-octaver' },
			{ id: 'picture', status: 'pass', type: 'image/png', size: 612 * 1024 }
		]);
		expect(countFailedChecks(checks)).toBe(0);
	});

	it('flags a new plugin whose id a plugin took since, or whose picture is missing', () => {
		const checks = toReviewChecks({ submission: NEW_PROPOSAL, authorId: AUTHOR_ID, plugin: PLUGIN });

		expect(toStatuses(checks)).toEqual({ controls: 'pass', id: 'fail', picture: 'fail' });
		expect(countFailedChecks(checks)).toBe(2);
	});

	it('passes changes to a plugin of the author, which keep the picture', () => {
		const checks = toReviewChecks({
			submission: UPDATE_PROPOSAL, authorId: AUTHOR_ID, plugin: PLUGIN, creditedMemberId: AUTHOR_ID
		});

		expect(checks).toEqual([
			{ id: 'controls', status: 'pass' },
			{ id: 'id', status: 'pass', pluginId: 'lm-bitcrusher' },
			{ id: 'author', status: 'pass' },
			{ id: 'picture', status: 'none', type: null, size: null }
		]);
	});

	it('flags changes to a plugin gone, or credited to someone else', () => {
		const gone = toReviewChecks({ submission: UPDATE_PROPOSAL, authorId: AUTHOR_ID });
		const taken = toReviewChecks({
			submission: UPDATE_PROPOSAL, authorId: AUTHOR_ID, plugin: PLUGIN, creditedMemberId: 'someone-else'
		});

		expect(toStatuses(gone)).toEqual({ controls: 'pass', id: 'fail', author: 'fail', picture: 'none' });
		expect(toStatuses(taken)).toEqual({ controls: 'pass', id: 'pass', author: 'fail', picture: 'none' });
	});

	it('checks the proposed controls before those of the plugin', () => {
		const submission = { ...UPDATE_PROPOSAL, fields: { controlPorts: [{ name: 'Bits', default: 30, min: 1, max: 24 }] } };

		const checks = toReviewChecks({ submission, authorId: AUTHOR_ID, plugin: PLUGIN, creditedMemberId: AUTHOR_ID });

		expect(checks[0]).toEqual({ id: 'controls', status: CHECK_STATUSES.fail });
	});

	it.each([
		['of a type the site does not serve', { type: 'image/svg+xml', size: 1000 }],
		['whose type the bucket lost', { type: null, size: 1000 }],
		['too large', { type: 'image/webp', size: MAX_PLUGIN_IMAGE_BYTES + 1 }],
		['of an unknown size', { type: 'image/png', size: undefined }]
	])('flags a proposed picture %s', (label, image) => {
		const submission = { ...UPDATE_PROPOSAL, hasImage: true };

		const [, , , picture] = toReviewChecks({ submission, authorId: AUTHOR_ID, plugin: PLUGIN, creditedMemberId: AUTHOR_ID, image });

		expect(picture.status).toBe('fail');
	});

	it('passes a picture at the largest size', () => {
		const submission = { ...UPDATE_PROPOSAL, hasImage: true };
		const image = { type: 'image/jpeg', size: MAX_PLUGIN_IMAGE_BYTES };

		const [, , , picture] = toReviewChecks({ submission, authorId: AUTHOR_ID, plugin: PLUGIN, creditedMemberId: AUTHOR_ID, image });

		expect(picture).toEqual({ id: 'picture', status: 'pass', type: 'image/jpeg', size: MAX_PLUGIN_IMAGE_BYTES });
	});

	it('reads a proposal without fields or controls as having valid controls', () => {
		const submission = { ...NEW_PROPOSAL, fields: undefined };

		expect(toReviewChecks({ submission, authorId: AUTHOR_ID, image: PNG })[0].status).toBe('pass');
	});

	it('flags controls that are not a list', () => {
		const submission = { ...NEW_PROPOSAL, fields: { controlPorts: 'Bits' } };

		expect(toReviewChecks({ submission, authorId: AUTHOR_ID, image: PNG })[0].status).toBe('fail');
	});
});
