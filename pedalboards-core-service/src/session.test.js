import { describe, expect, it, vi } from 'vitest';

import { MESSAGES } from './constants.js';
import { createRoleCheck, createSessionCheck, toMember } from './session.js';

/**
 * Builds a response of Express that records its status and its body.
 *
 * @returns {{ status: Function, json: Function, locals: object, statusCode?: number, body?: unknown }} The response.
 */
const createResponse = () => {
	const res = { locals: {} };
	res.status = vi.fn(code => { res.statusCode = code; return res; });
	res.json = vi.fn(body => { res.body = body; return res; });
	return res;
};

const USER = {
	id: 'user-1', email: 'lea@accounts.test', name: 'Léa', image: null, role: 'author', status: 'active',
	emailVerified: true, createdAt: new Date(), updatedAt: new Date()
};

describe('toMember', () => {
	it('keeps the fields that the member may see', () => {
		expect(toMember(USER)).toEqual({ id: 'user-1', email: 'lea@accounts.test', name: 'Léa', image: null, role: 'author' });
	});

	it('gives null for a missing picture', () => {
		const { image, ...withoutImage } = USER;

		expect(image).toBeNull();
		expect(toMember(withoutImage).image).toBeNull();
	});
});

describe('createSessionCheck', () => {
	it('answers 401 when the sign-in is not set up', async () => {
		const res = createResponse();
		const next = vi.fn();

		await createSessionCheck(null)({ headers: {} }, res, next);

		expect(res.statusCode).toBe(401);
		expect(next).not.toHaveBeenCalled();
	});

	it('answers 401 without a session', async () => {
		const auth = { api: { getSession: async () => null } };
		const res = createResponse();

		await createSessionCheck(auth)({ headers: {} }, res, vi.fn());

		expect(res.statusCode).toBe(401);
		expect(res.body).toEqual({ msg: MESSAGES.signInToContinue });
	});

	it('answers 403 to a suspended account', async () => {
		const auth = { api: { getSession: async () => ({ user: { ...USER, status: 'suspended' } }) } };
		const res = createResponse();

		await createSessionCheck(auth)({ headers: {} }, res, vi.fn());

		expect(res.statusCode).toBe(403);
	});

	it('gives the member to the next handlers', async () => {
		const auth = { api: { getSession: async () => ({ user: USER }) } };
		const res = createResponse();
		const next = vi.fn();

		await createSessionCheck(auth)({ headers: { cookie: 'a=b' } }, res, next);

		expect(next).toHaveBeenCalledWith();
		expect(res.locals.member).toEqual(toMember(USER));
	});

	it('passes an error of the session to the error handler', async () => {
		const error = new Error('D1 down');
		const auth = { api: { getSession: async () => { throw error; } } };
		const next = vi.fn();

		await createSessionCheck(auth)({ headers: {} }, createResponse(), next);

		expect(next).toHaveBeenCalledWith(error);
	});
});

describe('createRoleCheck', () => {
	it.each(['owner', 'author'])('lets the role %s through when allowed', role => {
		const res = createResponse();
		res.locals.member = { role };
		const next = vi.fn();

		createRoleCheck(['owner', 'author'])({}, res, next);

		expect(next).toHaveBeenCalled();
	});

	it.each([['a member', { role: 'member' }], ['no member', undefined], ['an unknown role', { role: 'admin' }]])(
		'answers 403 to %s',
		(label, member) => {
			const res = createResponse();
			res.locals.member = member;
			const next = vi.fn();

			createRoleCheck(['owner'])({}, res, next);

			expect(res.statusCode).toBe(403);
			expect(next).not.toHaveBeenCalled();
		}
	);
});
