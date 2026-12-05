// Routes of the signed-in member, under `/api/me` (decision 0017): who they are, and their display
// name. Every one of them sits behind the session check, and the changes behind the origin check.
import express, { Router } from 'express';

import { MAX_ACCOUNT_BODY, MAX_DISPLAY_NAME_LENGTH, ME_ROUTE, MESSAGES } from '../constants.js';
import { updateDisplayName } from '../db/accounts.js';
import { InvalidInputError } from '../errors.js';
import { createOriginCheck } from '../middlewares.js';
import { createSessionCheck } from '../session.js';

/** Control characters, which a display name may not hold */
const CONTROL_CHARACTERS = /\p{Cc}/u;

/**
 * Reads the display name of a request body: a text of 1 to 50 characters once its surrounding
 * spaces are removed, without control characters.
 *
 * @param {unknown} body - Parsed JSON body, such as `{ name: 'Léa' }`.
 * @returns {string} The display name.
 * @throws {InvalidInputError} When the body holds no such name.
 */
export const readDisplayName = body => {
	const name = typeof body?.name === 'string' ? body.name.trim() : '';
	const length = [...name].length;
	const isValidName = length > 0 && length <= MAX_DISPLAY_NAME_LENGTH && !CONTROL_CHARACTERS.test(name);
	if (!isValidName) {
		throw new InvalidInputError('The display name must hold 1 to 50 characters');
	}
	return name;
};

/**
 * Builds the router of the signed-in member, under `/api/me`:
 * - `GET /me`: the member;
 * - `PATCH /me`: changes their display name, from a JSON body `{ name }`.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {{ api: { getSession: Function } } | null} params.auth - Better Auth, or null when the sign-in is not set up.
 * @param {string[]} params.origins - Origins whose pages may change the account: the site and the admin.
 * @returns {import('express').Router} The router, to mount on `/api`.
 */
export const createMeRouter = ({ db, auth, origins }) => {
	const router = Router();

	router.use(ME_ROUTE, createOriginCheck(origins), createSessionCheck(auth));

	router.get(ME_ROUTE, (req, res) => {
		res.json({ msg: MESSAGES.memberFound, data: res.locals.member });
	});

	router.patch(ME_ROUTE, express.json({ limit: MAX_ACCOUNT_BODY }), async (req, res) => {
		const name = readDisplayName(req.body);
		await updateDisplayName({ db, userId: res.locals.member.id, name });
		res.json({ msg: MESSAGES.memberUpdated, data: { ...res.locals.member, name } });
	});

	return router;
};
