// Routes of the review of the proposals, under `/api/admin/submissions` (#298). The admin router
// mounts them behind the checks of the owner. Approving a proposal puts its picture under the
// plugin first, then writes the plugin, the proposal, the role of the author and the log in one
// batch; a failed batch puts the former picture back (decision 0017). The resized copies of the
// picture, which the browser of the admin makes when approving, go with it (#387, decision 0021),
// and so does its size (#388).
// The author gets the decision by email (#299).
import { Buffer } from 'node:buffer';

import express, { Router } from 'express';

import {
	ACCOUNT_STATUSES, ADMIN_ROUTE, DECISION_STATUSES, DECISIONS, MAX_DECISION_BODY, MESSAGES, OPEN_SUBMISSION_STATUSES,
	REVIEW_ROUTE, ROLES, SUBMISSION_KINDS, SUBMISSION_STATUSES
} from '../constants.js';
import { findMemberEmail } from '../db/members.js';
import { findPluginById } from '../db/plugins.js';
import {
	answerSubmission,
	approveSubmission,
	countMemberPlugins,
	countReviewQueue,
	DECISION_OUTCOMES,
	findCreditedPlugins,
	findNextPendingId,
	findReviewedSubmission,
	listReviewQueue
} from '../db/review.js';
import { createNotifier, toDecisionEmail } from '../email.js';
import { ConflictError } from '../errors.js';
import {
	deleteSubmissionImages, keepPluginImageCopies, savePluginImageCopies, toImageKey, toUploadedImageColumns
} from '../storage/images.js';
import { readImageCopies } from '../utils/image-copies.js';
import { readImageSize } from '../utils/image-size.js';
import { parseMultipartForm } from '../utils/multipart.js';
import { toReviewChecks } from '../utils/review-checks.js';
import { readDecision, readQueueStatus } from '../utils/review-input.js';

/** Paths of the queue, of its counts, of one proposal, of its picture and of its decision */
const QUEUE_PATH = `${ADMIN_ROUTE}${REVIEW_ROUTE}`;
const COUNTS_PATH = `${QUEUE_PATH}/counts`;
const REVIEW_PATH = `${QUEUE_PATH}/:submissionId`;
const REVIEW_IMAGE_PATH = `${REVIEW_PATH}/image`;
const DECISION_PATH = `${REVIEW_PATH}/decision`;

/** Headers of a proposed picture: for the owner alone, never kept by a cache, never sniffed */
const PRIVATE_IMAGE_HEADERS = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };

/** Type of a picture whose type the bucket lost */
const UNKNOWN_IMAGE_TYPE = 'application/octet-stream';

/** Reply of each change that a decision met in between, all answered with a 409 */
const CONFLICT_REPLIES = Object.freeze({
	[DECISION_OUTCOMES.submissionChanged]: MESSAGES.submissionChanged,
	[DECISION_OUTCOMES.pluginGone]: MESSAGES.pluginGone,
	[DECISION_OUTCOMES.pluginTaken]: MESSAGES.pluginExists
});

/**
 * A proposal as the review routes give it: without the key of its picture, with its plugin on the
 * site and its automatic checks while it is open.
 *
 * @typedef {Object} ReviewItem
 * @property {import('../db/review.js').ReviewedSubmission} submission - Without `imageKey`.
 * @property {Record<string, unknown> | null} plugin - Plugin that holds its id on the site.
 * @property {import('../utils/review-checks.js').ReviewCheck[] | null} checks - Its checks, null
 *   once decided.
 */

/**
 * Leaves the key of the picture out of a proposal, which `hasImage` stands for.
 *
 * @param {import('../db/review.js').ReviewedSubmission} submission - The proposal.
 * @returns {Record<string, unknown>} The proposal as the API gives it.
 */
const toPublicSubmission = (submission) => {
	const publicSubmission = { ...submission };
	delete publicSubmission.imageKey;
	return publicSubmission;
};

/**
 * Describes the proposed picture from the bucket, without reading it.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string | null} params.key - Key of the picture, null without one.
 * @returns {Promise<import('../utils/review-checks.js').ProposedImage | null>} Its type and size, or
 *   null when the bucket has none.
 */
const describeImage = async ({ images, key }) => {
	const object = key ? await images.head(key) : null;
	return object && { type: object.httpMetadata?.contentType ?? null, size: object.size };
};

/**
 * Adds to proposals their plugin on the site and, to the open ones, their automatic checks.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {import('../db/review.js').ReviewedSubmission[]} params.submissions - The proposals.
 * @returns {Promise<ReviewItem[]>} One item per proposal, in their order.
 */
const toReviewItems = async ({ db, images, submissions }) => {
	const credited = await findCreditedPlugins({ db, ids: [...new Set(submissions.map(({ pluginId }) => pluginId))] });
	return Promise.all(submissions.map(async (submission) => {
		const found = credited.get(submission.pluginId) ?? null;
		const isOpen = OPEN_SUBMISSION_STATUSES.includes(submission.status);
		const checks = isOpen
			? toReviewChecks({
				submission,
				authorId: submission.author.id,
				plugin: found?.plugin ?? null,
				creditedMemberId: found?.memberId ?? null,
				image: await describeImage({ images, key: submission.imageKey })
			})
			: null;
		return { submission: toPublicSubmission(submission), plugin: found?.plugin ?? null, checks };
	}));
};

/**
 * Puts the picture of a proposal and its resized copies under its plugin, before the approval
 * writes the plugin, and gives what undoes it: the former picture and copies come back, or the
 * new ones go.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {import('../db/review.js').ReviewedSubmission} params.submission - The proposal approved.
 * @param {string} params.publicOrigin - Origin of the image addresses.
 * @param {import('../utils/image-copies.js').ImageCopy[]} [params.copies=[]] - Copies of the picture,
 *   which the browser of the admin made.
 * @returns {Promise<{ screenshotUrl?: string, screenshotCopies?: Array<{ url: string, width: number }>,
 *   undo: () => Promise<void> }>} The addresses of the public picture and of its copies, none when
 *   the proposal keeps the former picture, and its undo.
 * @throws {ConflictError} When the proposed picture is gone from the bucket.
 */
const publishImage = async ({ images, submission, publicOrigin, copies = [] }) => {
	if (!submission.hasImage) {
		return { undo: async () => {} };
	}
	const proposed = await images.get(submission.imageKey);
	if (!proposed) {
		throw new ConflictError(`The picture of the proposal ${submission.id} is missing`, { reply: MESSAGES.submissionImageMissing });
	}
	const id = submission.pluginId;
	const publicKey = toImageKey(id);
	const former = await images.get(publicKey);
	const formerBytes = former && await former.arrayBuffer();
	const putFormerCopiesBack = await keepPluginImageCopies({ images, id });
	await images.put(publicKey, await proposed.arrayBuffer(), { httpMetadata: proposed.httpMetadata });
	await savePluginImageCopies({ images, id, copies });
	const undo = async () => {
		await (former
			? images.put(publicKey, formerBytes, { httpMetadata: former.httpMetadata })
			: images.delete(publicKey));
		await putFormerCopiesBack();
	};
	return { ...toUploadedImageColumns({ origin: publicOrigin, id, copies }), undo };
};

/**
 * Approves a proposal with its picture: the picture first, then the batch of the approval, whose
 * failure undoes the picture. Once approved, the private picture goes.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins and the accounts.
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {import('../db/review.js').ReviewedSubmission} params.submission - The proposal.
 * @param {string} params.actorId - Id of the owner.
 * @param {string} params.publicOrigin - Origin of the image addresses.
 * @param {import('../utils/image-copies.js').ImageCopy[]} [params.copies] - Copies of the picture.
 * @param {Partial<import('../utils/image-size.js').ImageSize>} [params.size] - Size of the picture.
 * @returns {Promise<string>} One of DECISION_OUTCOMES.
 * @throws {ConflictError} When a plugin already holds the id of a new one, or the picture is gone.
 */
const approveWithImage = async ({ db, images, submission, actorId, publicOrigin, copies, size }) => {
	// Checked before the picture moves, so that it never replaces the picture of another plugin
	const isNew = submission.kind === SUBMISSION_KINDS.new;
	if (isNew && await findPluginById({ db, id: submission.pluginId })) {
		return DECISION_OUTCOMES.pluginTaken;
	}
	const { screenshotUrl, screenshotCopies, undo } = await publishImage({ images, submission, publicOrigin, copies });
	let outcome;
	try {
		outcome = await approveSubmission({ db, submission, screenshotUrl, screenshotCopies, imageSize: size, actorId });
	} catch (error) {
		await undo();
		throw error;
	}
	if (outcome !== DECISION_OUTCOMES.decided) {
		await undo();
		return outcome;
	}
	await deleteSubmissionImages({ images, keys: [submission.imageKey] });
	return outcome;
};

/**
 * Gives the name of the plugin of a proposal: the one it proposes, or the one of the live plugin
 * that it changes, or its id.
 *
 * @param {Object} params
 * @param {import('../db/review.js').ReviewedSubmission} params.submission - The proposal.
 * @param {{ name?: string } | undefined} params.plugin - The plugin that holds its id, if any.
 * @returns {string} The name.
 */
export const toProposedPluginName = ({ submission, plugin }) => {
	const proposedName = submission.fields?.name;
	if (typeof proposedName === 'string' && proposedName.trim() !== '') {
		return proposedName.trim();
	}
	return plugin?.name || submission.pluginId;
};

/**
 * Tells the author of a proposal the decision by email. It never fails the request: the decision
 * is saved, and the author also sees it in their plugins. A failure to read their address is
 * logged, as the notifier logs a failure to send.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {import('../email.js').Notify} params.notify - Sender of the emails.
 * @param {import('../db/review.js').ReviewedSubmission} params.submission - The proposal, as it was before the decision.
 * @param {string} params.decision - One of DECISIONS.
 * @param {string | null} params.note - Note of the owner.
 * @param {string} [params.siteOrigin] - Origin of the site.
 * @param {string} [params.adminOrigin] - Origin of the admin.
 * @returns {Promise<void>} Settles once the email is sent or given up.
 */
const sendDecisionEmail = async ({
	db, notify, submission, decision, note, siteOrigin, adminOrigin
}) => {
	try {
		const [to, plugins] = await Promise.all([
			findMemberEmail({ db, id: submission.author.id }),
			findCreditedPlugins({ db, ids: [submission.pluginId] })
		]);
		await notify(toDecisionEmail({
			to,
			decision,
			pluginId: submission.pluginId,
			pluginName: toProposedPluginName({ submission, plugin: plugins.get(submission.pluginId)?.plugin }),
			submissionId: submission.id,
			isUpdate: submission.kind === SUBMISSION_KINDS.update,
			note,
			becomesAuthor: decision === DECISIONS.approve && submission.author.role === ROLES.member,
			siteOrigin,
			adminOrigin
		}));
	} catch (error) {
		console.error(`The email of the decision on ${submission.id} could not be written: ${error.message}`);
	}
};

/**
 * Builds the router of the review, under `/api/admin/submissions`:
 * - `GET ?status=`: the counts of each tab, and the proposals of one tab, pending by default;
 * - `GET /counts`: the counts alone, for the count of the menus;
 * - `GET /:submissionId`: one proposal, its plugin, its checks, its author and the next one to review;
 * - `GET /:submissionId/image`: its proposed picture;
 * - `POST /:submissionId/decision`: approves it, asks for changes or rejects it.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins and the accounts.
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.publicOrigin - Origin of the image addresses, the one of the public site.
 * @param {string} [params.siteOrigin] - Origin of the site in the emails; the public origin by default.
 * @param {string} [params.adminOrigin] - Origin of the admin in the emails.
 * @param {import('../email.js').Notify} [params.notify] - Sender of the emails; none by default.
 * @returns {import('express').Router} The router, to mount behind the checks of the owner.
 */
export const createReviewRouter = ({
	db, images, publicOrigin, siteOrigin = publicOrigin, adminOrigin, notify = createNotifier()
}) => {
	const router = Router();

	router.get(QUEUE_PATH, async (req, res) => {
		const status = readQueueStatus(req.query.status);
		const [counts, submissions] = await Promise.all([countReviewQueue(db), listReviewQueue({ db, status })]);
		res.json({ msg: MESSAGES.reviewQueueFound, data: { counts, submissions: await toReviewItems({ db, images, submissions }) } });
	});

	// Before the path of one proposal, whose ids are UUIDs
	router.get(COUNTS_PATH, async (req, res) => {
		res.json({ msg: MESSAGES.reviewCountsFound, data: await countReviewQueue(db) });
	});

	router.get(REVIEW_PATH, async (req, res) => {
		const { submissionId } = req.params;
		const submission = await findReviewedSubmission({ db, id: submissionId });
		if (!submission) {
			res.status(404).json({ msg: MESSAGES.submissionNotFound });
			return;
		}
		const [[item], pluginCount, nextId] = await Promise.all([
			toReviewItems({ db, images, submissions: [submission] }),
			countMemberPlugins({ db, memberId: submission.author.id }),
			findNextPendingId({ db, excludedId: submissionId })
		]);
		const author = { ...item.submission.author, pluginCount };
		res.json({ msg: MESSAGES.reviewFound, data: { ...item, submission: { ...item.submission, author }, nextId } });
	});

	router.get(REVIEW_IMAGE_PATH, async (req, res) => {
		const submission = await findReviewedSubmission({ db, id: req.params.submissionId });
		const image = submission?.imageKey ? await images.get(submission.imageKey) : null;
		if (!image) {
			res.status(404).json({ msg: MESSAGES.imageNotFound });
			return;
		}
		res.set({ ...PRIVATE_IMAGE_HEADERS, 'Content-Type': image.httpMetadata?.contentType ?? UNKNOWN_IMAGE_TYPE });
		res.send(Buffer.from(await image.arrayBuffer()));
	});

	// A JSON body, or a multipart form when an approval sends the copies of the picture; either
	// may give the size of the picture with its approval
	router.post(DECISION_PATH, parseMultipartForm, express.json({ limit: MAX_DECISION_BODY }), async (req, res) => {
		const { submissionId } = req.params;
		const { decision, note, updatedAt } = readDecision(req.body);
		const submission = await findReviewedSubmission({ db, id: submissionId });
		if (!submission) {
			res.status(404).json({ msg: MESSAGES.submissionNotFound });
			return;
		}
		if (submission.status !== SUBMISSION_STATUSES.pending) {
			throw new ConflictError(`The proposal ${submissionId} is not pending`, { reply: MESSAGES.submissionNotPending });
		}
		if (submission.updatedAt !== updatedAt) {
			throw new ConflictError(`The proposal ${submissionId} changed`, { reply: MESSAGES.submissionChanged });
		}
		if (submission.author.status === ACCOUNT_STATUSES.suspended) {
			throw new ConflictError(`The author of ${submissionId} is suspended`, { reply: MESSAGES.authorSuspended });
		}
		const isApproval = decision === DECISIONS.approve;
		const approvesPicture = isApproval && submission.hasImage;
		const copies = await readImageCopies({ files: req.files, hasImage: approvesPicture });
		const size = readImageSize({ body: req.body, hasImage: approvesPicture });
		const actorId = res.locals.member.id;
		const outcome = isApproval
			? await approveWithImage({ db, images, submission, actorId, publicOrigin, copies, size })
			: await answerSubmission({ db, submission, decision, status: DECISION_STATUSES[decision], note, actorId });
		if (outcome !== DECISION_OUTCOMES.decided) {
			throw new ConflictError(`The decision on ${submissionId} met a change: ${outcome}`, { reply: CONFLICT_REPLIES[outcome] });
		}
		await sendDecisionEmail({
			db, notify, submission, decision, note, siteOrigin, adminOrigin
		});
		const [decided, nextId] = await Promise.all([
			findReviewedSubmission({ db, id: submissionId }),
			findNextPendingId({ db, excludedId: submissionId })
		]);
		res.json({ msg: MESSAGES.submissionDecided, data: { submission: toPublicSubmission(decided), nextId } });
	});

	return router;
};
