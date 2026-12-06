// Routes of the signed-in member, under `/api/me` (decision 0017): who they are, their display
// name, a copy of their data, the deletion of their account, their pedalboards, their favourites
// and the plugins they propose. Every one of them sits behind the session check, and the changes
// behind the origin check.
import { fromNodeHeaders } from 'better-auth/node';
import express, { Router } from 'express';

import {
	BOARDS_ROUTE,
	DELETE_CONFIRMATION,
	EXPORT_FILE_NAME,
	EXPORT_ROUTE,
	FAVOURITES_ROUTE,
	MAX_ACCOUNT_BODY,
	MAX_BOARD_BODY,
	MAX_DISPLAY_NAME_LENGTH,
	MAX_IMPORT_BODY,
	ME_ROUTE,
	MESSAGES,
	PROPOSER_ROLES,
	ROLES,
	SUBMISSIONS_ROUTE
} from '../constants.js';
import { deleteAccount, exportAccount, updateDisplayName } from '../db/accounts.js';
import { createBoard, deleteBoard, importBoards, listBoards, updateBoard } from '../db/boards.js';
import { addFavourite, importFavourites, listFavourites, removeFavourite } from '../db/favourites.js';
import { countMemberPlugins } from '../db/plugins.js';
import { listSubmissionImageKeys } from '../db/submissions.js';
import { createNotifier, toAccountDeletedEmail } from '../email.js';
import { InvalidInputError } from '../errors.js';
import { createOriginCheck } from '../middlewares.js';
import { createRoleCheck, createSessionCheck } from '../session.js';
import { deleteSubmissionImages } from '../storage/images.js';
import {
	isPluginId, readBoardChanges, readFavouriteIds, readImportedBoards, readNewBoard
} from '../utils/board-input.js';
import { createSubmissionsRouter } from './submissions.js';

/** Paths of the copy of the data of the member, of their pedalboards and of their favourites */
const EXPORT_PATH = `${ME_ROUTE}${EXPORT_ROUTE}`;
const BOARDS_PATH = `${ME_ROUTE}${BOARDS_ROUTE}`;
const BOARD_PATH = `${BOARDS_PATH}/:boardId`;
const BOARDS_IMPORT_PATH = `${BOARDS_PATH}/import`;
const FAVOURITES_PATH = `${ME_ROUTE}${FAVOURITES_ROUTE}`;
const FAVOURITE_PATH = `${FAVOURITES_PATH}/:pluginId`;
const FAVOURITES_IMPORT_PATH = `${FAVOURITES_PATH}/import`;
const SUBMISSIONS_PATH = `${ME_ROUTE}${SUBMISSIONS_ROUTE}`;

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
 * Checks that a request to delete the account repeats the word that the member typed.
 *
 * @param {unknown} body - Parsed JSON body, such as `{ confirmation: 'DELETE' }`.
 * @throws {InvalidInputError} When it does not.
 */
export const checkDeleteConfirmation = body => {
	if (body?.confirmation !== DELETE_CONFIRMATION) {
		throw new InvalidInputError(`Type ${DELETE_CONFIRMATION} to delete the account`);
	}
};

/**
 * Gives the headers that end the session in the browser, from the sign-out of Better Auth: once the
 * account is deleted, its session is gone from D1, and these remove its cookie.
 *
 * @param {Object} params
 * @param {{ api: { signOut: Function } }} params.auth - Better Auth.
 * @param {import('express').Request} params.req - Request of the member.
 * @returns {Promise<string[]>} The Set-Cookie headers; none when the sign-out fails.
 */
const readSignOutCookies = async ({ auth, req }) => {
	try {
		const { headers } = await auth.api.signOut({ headers: fromNodeHeaders(req.headers), returnHeaders: true });
		return headers.getSetCookie();
	} catch {
		return [];
	}
};

/**
 * Reads the id of a plugin in the path of a favourite route.
 *
 * @param {unknown} value - Parameter of the path, decoded.
 * @returns {string} The id.
 * @throws {InvalidInputError} When it cannot be the id of a plugin.
 */
const readPluginIdParameter = value => {
	if (!isPluginId(value)) {
		throw new InvalidInputError('The id of a plugin must hold 1 to 100 characters');
	}
	return value;
};

/**
 * Builds the router of the signed-in member, under `/api/me`:
 * - `GET /me`: the member, with how their session was opened and the count of their plugins;
 * - `PATCH /me`: changes their display name, from a JSON body `{ name }`;
 * - `GET /me/boards`: their pedalboards, the last changed first;
 * - `POST /me/boards`: saves a pedalboard, from `{ name, pedals, description?, isPublic? }`;
 * - `PATCH /me/boards/:boardId`: changes any of these fields of one;
 * - `DELETE /me/boards/:boardId`: deletes one, and its public page with it;
 * - `POST /me/boards/import`: adds the pedalboards kept in the browser, `{ boards }`, each once;
 * - `GET /me/favourites`: the ids of their favourite plugins, the oldest first;
 * - `PUT` and `DELETE /me/favourites/:pluginId`: adds or removes one;
 * - `POST /me/favourites/import`: adds the favourites kept in the browser, `{ ids }`, each once;
 * - `/me/submissions`: the plugins that they propose, for a member or an author
 *   (src/routes/submissions.js).
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {R2Bucket} params.images - Bucket of the images, which holds the proposed pictures.
 * @param {{ api: { getSession: Function } } | null} params.auth - Better Auth, or null when the sign-in is not set up.
 * @param {string[]} params.origins - Origins whose pages may change the account: the site and the admin.
 * @param {import('express').RequestHandler} [params.checkSession] - Check that answers 401 or 403,
 *   or sets `res.locals.member`: the session of Better Auth by default, a fixed member in the local
 *   entry.
 * @param {import('../email.js').Notify} [params.notify] - Sender of the email that confirms a
 *   deletion (#299); none by default.
 * @returns {import('express').Router} The router, to mount on `/api`.
 */
export const createMeRouter = ({
	db, images, auth, origins, checkSession = createSessionCheck(auth), notify = createNotifier()
}) => {
	const router = Router();

	router.use(ME_ROUTE, createOriginCheck(origins), checkSession);
	router.use(SUBMISSIONS_PATH, createRoleCheck(PROPOSER_ROLES));
	router.use(createSubmissionsRouter({ db, images }));

	// With how the session was opened, which the account settings start again when disconnecting a
	// sign-in method needs a recent session (none for a fixed local member), and the count of the
	// plugins credited to the member, which the settings give an author
	router.get(ME_ROUTE, async (req, res) => {
		const { member, signInMethod = null } = res.locals;
		const pluginCount = await countMemberPlugins({ db, memberId: member.id });
		res.json({ msg: MESSAGES.memberFound, data: { ...member, signInMethod, pluginCount } });
	});

	router.patch(ME_ROUTE, express.json({ limit: MAX_ACCOUNT_BODY }), async (req, res) => {
		const name = readDisplayName(req.body);
		await updateDisplayName({ db, userId: res.locals.member.id, name });
		res.json({ msg: MESSAGES.memberUpdated, data: { ...res.locals.member, name } });
	});

	router.delete(ME_ROUTE, express.json({ limit: MAX_ACCOUNT_BODY }), async (req, res) => {
		checkDeleteConfirmation(req.body);
		const { member } = res.locals;
		// The site needs its owner: the role goes to another account first, by hand
		if (member.role === ROLES.owner) {
			res.status(403).json({ msg: MESSAGES.ownerAccountKept });
			return;
		}
		// The proposals go with the account, and their pictures after them
		const imageKeys = await listSubmissionImageKeys({ db, userId: member.id });
		await deleteAccount({ db, userId: member.id, email: member.email });
		await deleteSubmissionImages({ images, keys: imageKeys });
		const cookies = await readSignOutCookies({ auth, req });
		cookies.forEach(cookie => res.append('Set-Cookie', cookie));
		await notify(toAccountDeletedEmail({ to: member.email }));
		res.json({ msg: MESSAGES.memberDeleted });
	});

	router.get(EXPORT_PATH, async (req, res) => {
		const data = await exportAccount({ db, userId: res.locals.member.id });
		// The account went between the session check and the read: deleted on another device
		if (!data) {
			res.status(401).json({ msg: MESSAGES.signInToContinue });
			return;
		}
		res.set({
			'Cache-Control': 'no-store',
			'Content-Disposition': `attachment; filename="${EXPORT_FILE_NAME}"`
		});
		res.json({ msg: MESSAGES.memberExported, data: { exportedAt: new Date().toISOString(), ...data } });
	});

	router.get(BOARDS_PATH, async (req, res) => {
		const boards = await listBoards({ db, userId: res.locals.member.id });
		res.json({ msg: MESSAGES.boardsFound, data: boards });
	});

	router.post(BOARDS_PATH, express.json({ limit: MAX_BOARD_BODY }), async (req, res) => {
		const board = await createBoard({ db, userId: res.locals.member.id, board: readNewBoard(req.body) });
		res.status(201).json({ msg: MESSAGES.boardCreated, data: board });
	});

	router.post(BOARDS_IMPORT_PATH, express.json({ limit: MAX_IMPORT_BODY }), async (req, res) => {
		const userId = res.locals.member.id;
		const added = await importBoards({ db, userId, boards: readImportedBoards(req.body) });
		res.json({ msg: MESSAGES.boardsImported, data: { added, boards: await listBoards({ db, userId }) } });
	});

	router.patch(BOARD_PATH, express.json({ limit: MAX_BOARD_BODY }), async (req, res) => {
		const changes = readBoardChanges(req.body);
		const board = await updateBoard({ db, userId: res.locals.member.id, id: req.params.boardId, changes });
		if (!board) {
			res.status(404).json({ msg: MESSAGES.boardNotFound });
			return;
		}
		res.json({ msg: MESSAGES.boardUpdated, data: board });
	});

	router.delete(BOARD_PATH, async (req, res) => {
		const isDeleted = await deleteBoard({ db, userId: res.locals.member.id, id: req.params.boardId });
		if (!isDeleted) {
			res.status(404).json({ msg: MESSAGES.boardNotFound });
			return;
		}
		res.json({ msg: MESSAGES.boardDeleted });
	});

	router.get(FAVOURITES_PATH, async (req, res) => {
		const ids = await listFavourites({ db, userId: res.locals.member.id });
		res.json({ msg: MESSAGES.favouritesFound, data: ids });
	});

	router.post(FAVOURITES_IMPORT_PATH, express.json({ limit: MAX_IMPORT_BODY }), async (req, res) => {
		const userId = res.locals.member.id;
		const added = await importFavourites({ db, userId, ids: readFavouriteIds(req.body) });
		res.json({ msg: MESSAGES.favouritesImported, data: { added, ids: await listFavourites({ db, userId }) } });
	});

	router.put(FAVOURITE_PATH, async (req, res) => {
		const userId = res.locals.member.id;
		await addFavourite({ db, userId, pluginId: readPluginIdParameter(req.params.pluginId) });
		res.json({ msg: MESSAGES.favouriteAdded, data: await listFavourites({ db, userId }) });
	});

	router.delete(FAVOURITE_PATH, async (req, res) => {
		const userId = res.locals.member.id;
		await removeFavourite({ db, userId, pluginId: readPluginIdParameter(req.params.pluginId) });
		res.json({ msg: MESSAGES.favouriteRemoved, data: await listFavourites({ db, userId }) });
	});

	return router;
};
