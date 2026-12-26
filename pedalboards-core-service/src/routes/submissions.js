// Routes of the plugins that a member proposes, under `/api/me/submissions` (#297). The account
// router mounts them behind its origin and session checks, then the check of PROPOSER_ROLES. A
// proposal and its picture stay apart from the plugins and their pictures: nothing reaches the
// site before the owner approves it (#298).
import { Buffer } from 'node:buffer';

import { Router } from 'express';

import {
	ME_ROUTE, MESSAGES, OPEN_SUBMISSION_STATUSES, SUBMISSION_KINDS, SUBMISSION_STATUSES, SUBMISSIONS_ROUTE
} from '../constants.js';
import { findPluginById } from '../db/plugins.js';
import {
	createSubmission,
	deleteSubmission,
	findCreditedPlugin,
	findSubmission,
	listMemberPlugins,
	listSubmissions,
	resendSubmission
} from '../db/submissions.js';
import { ConflictError, InvalidInputError } from '../errors.js';
import { deleteSubmissionImages, saveSubmissionImage, toSubmissionImageKey } from '../storage/images.js';
import { isPluginId } from '../utils/board-input.js';
import { parseMultipartForm } from '../utils/multipart.js';
import {
	readProposedFields, readProposedImage, readProposedPlugin, toProposedChanges
} from '../utils/proposal-form.js';

/** Paths of the proposals, of one proposal and of its picture */
const SUBMISSIONS_PATH = `${ME_ROUTE}${SUBMISSIONS_ROUTE}`;
const SUBMISSION_PATH = `${SUBMISSIONS_PATH}/:submissionId`;
const SUBMISSION_IMAGE_PATH = `${SUBMISSION_PATH}/image`;

/** Headers of the picture of a proposal: for its author alone, never kept by a cache, never sniffed */
const PRIVATE_IMAGE_HEADERS = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };

/** Type of a picture whose type the bucket lost */
const UNKNOWN_IMAGE_TYPE = 'application/octet-stream';

/**
 * What a form proposes, once checked.
 *
 * @typedef {Object} Proposal
 * @property {'new' | 'update'} kind - A new plugin, or changes to a plugin of the member.
 * @property {string} pluginId - Id of the plugin.
 * @property {import('../utils/proposal-form.js').ProposedFields} fields - Its fields, or the changes.
 */

/**
 * A refusal that a route answers as it comes.
 *
 * @typedef {Object} Refusal
 * @property {number} status - HTTP status.
 * @property {string} msg - Message of MESSAGES.
 */

/**
 * Raises the refusal of a proposal that is no longer open: approved or rejected.
 *
 * @param {string} id - Id of the proposal.
 * @throws {ConflictError} Always, whose reply says so.
 */
const throwClosedSubmission = id => {
	throw new ConflictError(`The proposal ${id} is no longer open`, { reply: MESSAGES.submissionClosed });
};

/**
 * Reads a proposed new plugin: its fields, a picture, and an id that no plugin holds yet.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {Record<string, unknown>} params.body - Text fields of the form.
 * @param {boolean} params.hasImage - Whether the proposal holds a picture, sent now or before.
 * @returns {Promise<Proposal>} The proposal.
 * @throws {InvalidInputError} When a field is invalid, or the picture is missing.
 * @throws {ConflictError} When a plugin already holds the id that the name gives.
 */
const readNewProposal = async ({ db, body, hasImage }) => {
	const { pluginId, fields } = readProposedPlugin(body);
	if (!hasImage) {
		throw new InvalidInputError('A new plugin needs its picture');
	}
	const plugin = await findPluginById({ db, id: pluginId });
	if (plugin) {
		throw new ConflictError(`The id ${pluginId} is taken`);
	}
	return { kind: SUBMISSION_KINDS.new, pluginId, fields };
};

/**
 * Reads proposed changes to a plugin of the member: the fields that differ from the plugin, so that
 * approving them later writes them alone.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {string} params.memberId - Id of the member.
 * @param {unknown} params.pluginId - Id of the plugin, as the form or the proposal gives it.
 * @param {Record<string, unknown>} params.body - Text fields of the form.
 * @param {boolean} params.hasImage - Whether the proposal holds a picture, sent now or before, which
 *   is a change by itself.
 * @returns {Promise<{ proposal: Proposal } | { refusal: Refusal }>} The proposal, or why it is
 *   refused: an unknown plugin, or the plugin of someone else.
 * @throws {InvalidInputError} When a field is invalid, or nothing changes.
 */
const readUpdateProposal = async ({ db, memberId, pluginId, body, hasImage }) => {
	if (!isPluginId(pluginId)) {
		throw new InvalidInputError('The id of a plugin must hold 1 to 100 characters');
	}
	const credited = await findCreditedPlugin({ db, id: pluginId });
	if (!credited) {
		return { refusal: { status: 404, msg: MESSAGES.pluginNotFound } };
	}
	if (credited.memberId !== memberId) {
		return { refusal: { status: 403, msg: MESSAGES.pluginOfAnotherMember } };
	}
	const fields = toProposedChanges({ plugin: credited.plugin, fields: readProposedFields(body) });
	const hasChanges = Object.keys(fields).length > 0 || hasImage;
	if (!hasChanges) {
		throw new InvalidInputError('Nothing to change');
	}
	return { proposal: { kind: SUBMISSION_KINDS.update, pluginId, fields } };
};

/**
 * Saves the picture of a proposal, then runs the write of the proposal; when the write fails, a
 * picture that the proposal did not hold before goes.
 *
 * @template T
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.key - Key of the picture.
 * @param {File | null} params.image - Picture of the form, if any.
 * @param {boolean} [params.hadImage] - Whether the proposal held a picture under this key already.
 * @param {() => Promise<T>} params.write - Write of the proposal.
 * @returns {Promise<T>} The result of the write.
 */
const writeWithImage = async ({ images, key, image, hadImage = false, write }) => {
	if (image) {
		await saveSubmissionImage({ images, key, image });
	}
	try {
		return await write();
	} catch (error) {
		const isNewImage = Boolean(image) && !hadImage;
		if (isNewImage) {
			await deleteSubmissionImages({ images, keys: [key] });
		}
		throw error;
	}
};

/**
 * Builds the router of the proposals of the signed-in member, under `/api/me/submissions`:
 * - `GET`: the plugins credited to them, and their proposals that are not approved;
 * - `POST`: sends a multipart form for review, the plugin form of the admin: a new plugin with its
 *   picture, or, with a `pluginId` field, changes to a plugin credited to them;
 * - `PUT /:submissionId`: sends a proposal again, corrected, while it is in review or the owner
 *   asked for changes;
 * - `DELETE /:submissionId`: withdraws a proposal, or clears a rejected one, with its picture;
 * - `GET /:submissionId/image`: the proposed picture, to its author alone.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins and the accounts.
 * @param {R2Bucket} params.images - Bucket of the images.
 * @returns {import('express').Router} The router, to mount behind the checks of the account.
 */
export const createSubmissionsRouter = ({ db, images }) => {
	const router = Router();

	router.get(SUBMISSIONS_PATH, async (req, res) => {
		const userId = res.locals.member.id;
		const [plugins, submissions] = await Promise.all([listMemberPlugins({ db, userId }), listSubmissions({ db, userId })]);
		res.json({ msg: MESSAGES.submissionsFound, data: { plugins, submissions } });
	});

	router.post(SUBMISSIONS_PATH, parseMultipartForm, async (req, res) => {
		const memberId = res.locals.member.id;
		const image = await readProposedImage(req.files.image);
		const isUpdate = req.body.pluginId !== undefined;
		const { proposal, refusal } = isUpdate
			? await readUpdateProposal({ db, memberId, pluginId: req.body.pluginId, body: req.body, hasImage: Boolean(image) })
			: { proposal: await readNewProposal({ db, body: req.body, hasImage: Boolean(image) }) };
		if (refusal) {
			res.status(refusal.status).json({ msg: refusal.msg });
			return;
		}
		const id = crypto.randomUUID();
		const key = toSubmissionImageKey(id);
		const submission = await writeWithImage({
			images,
			key,
			image,
			write: () => createSubmission({ db, userId: memberId, submission: { id, ...proposal, imageKey: image ? key : null } })
		});
		res.status(201).json({ msg: MESSAGES.submissionCreated, data: submission });
	});

	router.put(SUBMISSION_PATH, parseMultipartForm, async (req, res) => {
		const memberId = res.locals.member.id;
		const { submissionId } = req.params;
		const submission = await findSubmission({ db, userId: memberId, id: submissionId });
		if (!submission) {
			res.status(404).json({ msg: MESSAGES.submissionNotFound });
			return;
		}
		if (!OPEN_SUBMISSION_STATUSES.includes(submission.status)) {
			throwClosedSubmission(submissionId);
		}
		const image = await readProposedImage(req.files.image);
		const hasImage = Boolean(image) || submission.hasImage;
		const isUpdate = submission.kind === SUBMISSION_KINDS.update;
		const { proposal, refusal } = isUpdate
			? await readUpdateProposal({ db, memberId, pluginId: submission.pluginId, body: req.body, hasImage })
			: { proposal: await readNewProposal({ db, body: req.body, hasImage }) };
		if (refusal) {
			res.status(refusal.status).json({ msg: refusal.msg });
			return;
		}
		const key = toSubmissionImageKey(submissionId);
		const changes = { pluginId: proposal.pluginId, fields: proposal.fields, imageKey: image ? key : null };
		const sent = await writeWithImage({
			images,
			key,
			image,
			hadImage: submission.hasImage,
			write: () => resendSubmission({ db, userId: memberId, id: submissionId, changes })
		});
		// The owner answered between the read and the write
		if (!sent) {
			throwClosedSubmission(submissionId);
		}
		res.json({ msg: MESSAGES.submissionUpdated, data: sent });
	});

	router.delete(SUBMISSION_PATH, async (req, res) => {
		const userId = res.locals.member.id;
		const { submissionId } = req.params;
		const submission = await findSubmission({ db, userId, id: submissionId });
		if (!submission) {
			res.status(404).json({ msg: MESSAGES.submissionNotFound });
			return;
		}
		if (submission.status === SUBMISSION_STATUSES.approved) {
			throwClosedSubmission(submissionId);
		}
		const deleted = await deleteSubmission({ db, userId, id: submissionId });
		// The owner approved it between the read and the deletion
		if (!deleted) {
			throwClosedSubmission(submissionId);
		}
		await deleteSubmissionImages({ images, keys: [deleted.imageKey] });
		res.json({ msg: MESSAGES.submissionDeleted });
	});

	router.get(SUBMISSION_IMAGE_PATH, async (req, res) => {
		const { submissionId } = req.params;
		const submission = await findSubmission({ db, userId: res.locals.member.id, id: submissionId });
		const image = submission?.hasImage ? await images.get(toSubmissionImageKey(submissionId)) : null;
		if (!image) {
			res.status(404).json({ msg: MESSAGES.imageNotFound });
			return;
		}
		res.set({ ...PRIVATE_IMAGE_HEADERS, 'Content-Type': image.httpMetadata?.contentType ?? UNKNOWN_IMAGE_TYPE });
		res.send(Buffer.from(await image.arrayBuffer()));
	});

	return router;
};
