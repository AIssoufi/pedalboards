// Routes of the members page of the admin, under `/api/admin/members` (#298). The admin router
// mounts them behind the checks of the owner, who reads the members and changes their role or
// their status, never their own.
import express, { Router } from 'express';

import {
	ACCOUNT_STATUSES, ADMIN_ROUTE, MAX_MEMBER_BODY, MEMBERS_ROUTE, MESSAGES, ROLES
} from '../constants.js';
import {
	changeMember, findMember, listMembers, MEMBER_CHANGE_OUTCOMES
} from '../db/members.js';
import {
	createNotifier, toAuthorRoleEmail, toRestorationEmail, toSuspensionEmail
} from '../email.js';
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
 * Writes the email of a saved change of a member, if it sends one: the author role (#299), the
 * suspension with its reason, or the restoration (#333). Removing the author role sends none.
 *
 * @param {Object} params
 * @param {import('../db/members.js').MemberChange} params.change - The saved change.
 * @param {string} params.to - Address of the member.
 * @param {string} [params.adminOrigin] - Origin of the admin.
 * @param {string} [params.siteOrigin] - Origin of the site.
 * @returns {import('../email.js').Email | null} The email, or null.
 */
const toMemberChangeEmail = ({ change, to, adminOrigin, siteOrigin }) => {
	if (change.role === ROLES.author) {
		return toAuthorRoleEmail({ to, adminOrigin });
	}
	if (change.status === ACCOUNT_STATUSES.suspended) {
		return toSuspensionEmail({ to, reason: change.reason });
	}
	if (change.status === ACCOUNT_STATUSES.active) {
		return toRestorationEmail({ to, siteOrigin });
	}
	return null;
};

/**
 * Builds the router of the members, under `/api/admin/members`:
 * - `GET ?query=`: the members whose name or address holds the search, with their counts;
 * - `PATCH /:memberId`: gives a member the role `author` or `member`, or the status `suspended`,
 *   with a required `reason`, or `active`, which the log keeps. Suspending a member signs them out.
 *   A member made author (#299), suspended or restored (#333) gets an email.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} [params.adminOrigin] - Origin of the admin in the emails.
 * @param {string} [params.siteOrigin] - Origin of the site in the emails.
 * @param {import('../email.js').Notify} [params.notify] - Sender of the emails; none by default.
 * @returns {import('express').Router} The router, to mount behind the checks of the owner.
 */
export const createMembersRouter = ({ db, adminOrigin, siteOrigin, notify = createNotifier() }) => {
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
		const email = outcome === MEMBER_CHANGE_OUTCOMES.changed
			? toMemberChangeEmail({ change, to: member?.email, adminOrigin, siteOrigin })
			: null;
		if (email) {
			await notify(email);
		}
		res.json({ msg: MESSAGES.memberChanged, data: member });
	});

	return router;
};
