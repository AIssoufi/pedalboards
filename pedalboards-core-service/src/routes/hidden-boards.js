// Routes of the public pedalboards that the owner hides, under `/api/admin/boards` (#334 and #349,
// P8 and P11 of docs/decisions/0024-design-decisions-of-the-member-accounts.md). The admin router
// mounts them behind the checks of the owner, who lists the boards they hid, reads a public board,
// hidden or not, and hides it with a reason or shows it again, never one of their own.
import express, { Router } from 'express';

import {
	ADMIN_ROUTE, HIDDEN_BOARDS_ROUTE, MAX_HIDING_BODY, MESSAGES
} from '../constants.js';
import {
	changeBoardHiding, findBoardForOwner, HIDING_OUTCOMES, listHiddenBoards
} from '../db/boards.js';
import { createNotifier, toBoardHiddenEmail, toBoardShownEmail } from '../email.js';
import { isBoardSlug } from '../utils/board-input.js';
import { readBoardHiding } from '../utils/review-input.js';

/** Path of the list of the hidden pedalboards */
const HIDDEN_BOARDS_PATH = `${ADMIN_ROUTE}${HIDDEN_BOARDS_ROUTE}`;

/** Path of one public pedalboard, by the slug of its page */
const HIDDEN_BOARD_PATH = `${HIDDEN_BOARDS_PATH}/:slug`;

/** Refusal of each outcome of a change that changed nothing on purpose */
const REFUSALS = Object.freeze({
	[HIDING_OUTCOMES.notFound]: { status: 404, msg: MESSAGES.boardNotFound },
	[HIDING_OUTCOMES.ownBoard]: { status: 403, msg: MESSAGES.ownBoardUnchanged }
});

/**
 * Builds the router of the hidden pedalboards, under `/api/admin/boards`:
 * - `GET /`: the boards that the owner hid, the last hidden first, 200 at most, with their author,
 *   reason and date, and how many there are in all;
 * - `GET /:slug`: a public board as the owner sees it, hidden or not, with the reason and whether
 *   it is one of their own;
 * - `PATCH /:slug`: hides it, from `{ isHidden: true, reason }`, or shows it again, from
 *   `{ isHidden: false }`. Each change goes in the log, and its author gets an email.
 *
 * A private board, a deleted one, one of a suspended member and a slug that the API cannot draw
 * answer the same 404, as on the public route.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} [params.siteOrigin] - Origin of the site in the emails.
 * @param {import('../email.js').Notify} [params.notify] - Sender of the emails; none by default.
 * @returns {import('express').Router} The router, to mount behind the checks of the owner.
 */
export const createHiddenBoardsRouter = ({ db, siteOrigin, notify = createNotifier() }) => {
	const router = Router();

	/**
	 * Reads a public pedalboard as the owner sees it, by a slug that the API may have drawn.
	 *
	 * @param {Object} params
	 * @param {string} params.slug - Slug of the path.
	 * @param {string} params.ownerId - Id of the owner.
	 * @returns {Promise<import('../db/boards.js').OwnerBoard | null>} The board, or null.
	 */
	const readOwnerBoard = ({ slug, ownerId }) => (isBoardSlug(slug) ? findBoardForOwner({ db, slug, ownerId }) : null);

	router.get(HIDDEN_BOARDS_PATH, async (req, res) => {
		const data = await listHiddenBoards({ db });
		res.set('Cache-Control', 'no-store');
		res.json({ msg: MESSAGES.hiddenBoardsFound, data });
	});

	router.get(HIDDEN_BOARD_PATH, async (req, res) => {
		const board = await readOwnerBoard({ slug: req.params.slug, ownerId: res.locals.member.id });
		res.set('Cache-Control', 'no-store');
		if (!board) {
			res.status(404).json({ msg: MESSAGES.boardNotFound });
			return;
		}
		res.json({ msg: MESSAGES.boardOfOwnerFound, data: board });
	});

	router.patch(HIDDEN_BOARD_PATH, express.json({ limit: MAX_HIDING_BODY }), async (req, res) => {
		const { slug } = req.params;
		const ownerId = res.locals.member.id;
		const hiding = readBoardHiding(req.body);
		if (!isBoardSlug(slug)) {
			res.status(404).json({ msg: MESSAGES.boardNotFound });
			return;
		}
		const { outcome, board } = await changeBoardHiding({ db, slug, hiding, actorId: ownerId });
		const refusal = REFUSALS[outcome];
		if (refusal) {
			res.status(refusal.status).json({ msg: refusal.msg });
			return;
		}
		if (outcome === HIDING_OUTCOMES.changed) {
			const email = hiding.isHidden
				? toBoardHiddenEmail({ to: board.authorEmail, boardName: board.name, reason: hiding.reason, siteOrigin })
				: toBoardShownEmail({ to: board.authorEmail, boardName: board.name, slug: board.slug, siteOrigin });
			await notify(email);
		}
		// The author may have deleted the board, or made it private, in the meantime
		const changed = await readOwnerBoard({ slug, ownerId });
		res.set('Cache-Control', 'no-store');
		if (!changed) {
			res.status(404).json({ msg: MESSAGES.boardNotFound });
			return;
		}
		res.json({ msg: hiding.isHidden ? MESSAGES.boardHidden : MESSAGES.boardShown, data: changed });
	});

	return router;
};
