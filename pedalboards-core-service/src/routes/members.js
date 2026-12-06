// Routes of the members page of the admin, under `/api/admin/members` (#298). The admin router
// mounts them behind the checks of the owner, who reads the members and changes their role or
// their status, never their own.
import express, { Router } from 'express';

import { ADMIN_ROUTE, MAX_MEMBER_BODY, MEMBERS_ROUTE, MESSAGES, ROLES } from '../constants.js';
import {
	changeMember, findMember, listMembers, MEMBER_CHANGE_OUTCOMES
} from '../db/members.js';
import { createNotifier, toAuthorRoleEmail } from '../email.js';
import { readMemberChange, readMemberQuery } from '../utils/review-input.js';

/** Paths of the members and of one member */
const MEMBERS_PATH = `${ADMIN_ROUTE}${MEMBERS_ROUTE}`;
const MEMBER_PATH = `${MEMBERS_PATH}/:memberId`;

/** Refusal of each outcome of a change that changed nothing on purpose */
const REFUSALS = Object.freeze({
	[MEMBER_CHANGE_OUTCOMES.notFound]: { status: 404, msg: MESSAGES.memberNotFound },
	[MEMBER_CHANGE_OUTCOMES.owner]: { status: 403, msg: MESSAGES.ownerUnchanged }
});

/**
 * Builds the router of the members, under `/api/admin/members`:
 * - `GET ?query=`: the members whose name or address holds the search, with their counts;
 * - `PATCH /:memberId`: gives a member the role `author` or `member`, or the status `suspended` or
 *   `active`, which the log keeps. Suspending a member signs them out; a member made author gets
 *   an email (#299).
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} [params.adminOrigin] - Origin of the admin in the emails.
 * @param {import('../email.js').Notify} [params.notify] - Sender of the emails; none by default.
 * @returns {import('express').Router} The router, to mount behind the checks of the owner.
 */
export const createMembersRouter = ({ db, adminOrigin, notify = createNotifier() }) => {
	const router = Router();

	router.get(MEMBERS_PATH, async (req, res) => {
		const query = readMemberQuery(req.query.query);
		res.json({ msg: MESSAGES.membersFound, data: await listMembers({ db, query }) });
	});

	router.patch(MEMBER_PATH, express.json({ limit: MAX_MEMBER_BODY }), async (req, res) => {
		const { memberId } = req.params;
		const change = readMemberChange(req.body);
		const actorId = res.locals.member.id;
		const outcome = memberId === actorId
			? MEMBER_CHANGE_OUTCOMES.owner
			: await changeMember({ db, id: memberId, change, actorId });
		const refusal = REFUSALS[outcome];
		if (refusal) {
			res.status(refusal.status).json({ msg: refusal.msg });
			return;
		}
		const member = await findMember({ db, id: memberId });
		const isNewAuthor = outcome === MEMBER_CHANGE_OUTCOMES.changed && change.role === ROLES.author;
		if (isNewAuthor) {
			await notify(toAuthorRoleEmail({ to: member?.email, adminOrigin }));
		}
		res.json({ msg: MESSAGES.memberChanged, data: member });
	});

	return router;
};
