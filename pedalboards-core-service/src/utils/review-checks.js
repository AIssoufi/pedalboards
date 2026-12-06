// The automatic checks of a proposal, which the review queue and the review page of the admin show
// beside it (#298). They read what the proposal, the plugin on the site and the bucket hold now,
// so a check passed when the member sent it can fail at review time: a plugin taken since, a
// plugin credited to someone else.
import { MAX_PLUGIN_IMAGE_BYTES, PLUGIN_IMAGE_TYPES, SUBMISSION_KINDS } from '../constants.js';

/** Results of a check: it passes, it needs a look, or it has nothing to check */
export const CHECK_STATUSES = Object.freeze({ pass: 'pass', fail: 'fail', none: 'none' });

/** What each check looks at, in the order that the admin lists them */
export const CHECK_IDS = Object.freeze({ controls: 'controls', id: 'id', author: 'author', picture: 'picture' });

/**
 * One automatic check of a proposal. The admin writes its sentence from its id, its status and
 * its values.
 *
 * @typedef {Object} ReviewCheck
 * @property {'controls' | 'id' | 'author' | 'picture'} id - What it looks at.
 * @property {'pass' | 'fail' | 'none'} status - Its result.
 * @property {string} [pluginId] - Id of the plugin, for the check of the id.
 * @property {string | null} [type] - Type of the proposed picture, for the check of the picture.
 * @property {number | null} [size] - Size of the proposed picture in bytes, for that check too.
 */

/**
 * The proposed picture, as the bucket describes it.
 *
 * @typedef {Object} ProposedImage
 * @property {string | null} type - Its type, null when the bucket lost it.
 * @property {number} size - Its size in bytes.
 */

/**
 * Tells whether a control has a name and a default between its lowest and highest values.
 *
 * @param {unknown} control - Control of a proposal or of a plugin.
 * @returns {boolean} Whether it is valid.
 */
export const isValidControl = (control) => {
	if (control === null || typeof control !== 'object') {
		return false;
	}
	const { name, default: defaultValue, min, max } = control;
	const hasName = typeof name === 'string' && name.trim() !== '';
	const areNumbers = [defaultValue, min, max].every(Number.isFinite);
	return hasName && areNumbers && min <= defaultValue && defaultValue <= max;
};

/**
 * Checks the controls that the plugin would have once approved: the proposed ones, or those of the
 * plugin when the proposal keeps them.
 *
 * @param {Object} params
 * @param {Record<string, unknown>} params.fields - Proposed fields.
 * @param {Record<string, unknown> | null} params.plugin - Plugin on the site, null for a new one.
 * @returns {ReviewCheck} The check.
 */
const checkControls = ({ fields, plugin }) => {
	const controls = fields.controlPorts ?? plugin?.controlPorts ?? [];
	const isValid = Array.isArray(controls) && controls.every(isValidControl);
	return { id: CHECK_IDS.controls, status: isValid ? CHECK_STATUSES.pass : CHECK_STATUSES.fail };
};

/**
 * Checks the id: free for a new plugin, still on the site for changes.
 *
 * @param {Object} params
 * @param {import('../db/submissions.js').Submission} params.submission - The proposal.
 * @param {Record<string, unknown> | null} params.plugin - Plugin that holds its id now, if any.
 * @returns {ReviewCheck} The check, with the id.
 */
const checkId = ({ submission, plugin }) => {
	const isNew = submission.kind === SUBMISSION_KINDS.new;
	const isFine = isNew ? plugin === null : plugin !== null;
	return { id: CHECK_IDS.id, status: isFine ? CHECK_STATUSES.pass : CHECK_STATUSES.fail, pluginId: submission.pluginId };
};

/**
 * Checks that the plugin of proposed changes is still credited to the author of the proposal.
 *
 * @param {Object} params
 * @param {string} params.authorId - Id of the author of the proposal.
 * @param {string | null} params.creditedMemberId - Id of the member credited with the plugin.
 * @returns {ReviewCheck} The check.
 */
const checkAuthor = ({ authorId, creditedMemberId }) => ({
	id: CHECK_IDS.author,
	status: creditedMemberId === authorId ? CHECK_STATUSES.pass : CHECK_STATUSES.fail
});

/**
 * Checks the proposed picture: its type and its size. Changes without a picture keep the one on
 * the site; a new plugin needs one.
 *
 * @param {Object} params
 * @param {import('../db/submissions.js').Submission} params.submission - The proposal.
 * @param {ProposedImage | null} params.image - The proposed picture, null when the bucket has none.
 * @returns {ReviewCheck} The check, with the type and the size of the picture.
 */
const checkPicture = ({ submission, image }) => {
	const isNew = submission.kind === SUBMISSION_KINDS.new;
	if (!submission.hasImage && !isNew) {
		return { id: CHECK_IDS.picture, status: CHECK_STATUSES.none, type: null, size: null };
	}
	const isAccepted = image !== null
		&& PLUGIN_IMAGE_TYPES.includes(image.type)
		&& Number.isFinite(image.size)
		&& image.size <= MAX_PLUGIN_IMAGE_BYTES;
	return {
		id: CHECK_IDS.picture,
		status: isAccepted ? CHECK_STATUSES.pass : CHECK_STATUSES.fail,
		type: image?.type ?? null,
		size: image?.size ?? null
	};
};

/**
 * Runs the automatic checks of a proposal: the controls, the id, for changes the author of the
 * plugin, and the picture.
 *
 * @param {Object} params
 * @param {import('../db/submissions.js').Submission} params.submission - The proposal.
 * @param {string} params.authorId - Id of its author.
 * @param {Record<string, unknown> | null} [params.plugin] - Plugin that holds its id on the site.
 * @param {string | null} [params.creditedMemberId] - Member credited with that plugin.
 * @param {ProposedImage | null} [params.image] - The proposed picture, as the bucket describes it.
 * @returns {ReviewCheck[]} The checks, in the order of CHECK_IDS.
 */
export const toReviewChecks = ({ submission, authorId, plugin = null, creditedMemberId = null, image = null }) => {
	const fields = submission.fields ?? {};
	const isUpdate = submission.kind === SUBMISSION_KINDS.update;
	return [
		checkControls({ fields, plugin }),
		checkId({ submission, plugin }),
		...(isUpdate ? [checkAuthor({ authorId, creditedMemberId })] : []),
		checkPicture({ submission, image })
	];
};

/**
 * Counts the checks that need a look, for the line of the proposal in the queue.
 *
 * @param {ReviewCheck[]} checks - The checks.
 * @returns {number} How many failed.
 */
export const countFailedChecks = checks => checks.filter(check => check.status === CHECK_STATUSES.fail).length;
