// Tests of the review routes in src/routes/review.js, as the deployed Worker mounts them: behind
// the origin, the session and the owner role (src/worker-app.js), through a test server. The
// authors are written in D1 directly, and their proposals through src/db/submissions.js.
import { env } from 'cloudflare:workers';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
	ADMIN_ORIGIN, signInByLink, toTestAuthSettings, toTestEmail
} from '../../test/accounts.js';
import { callServer } from '../../test/call-server.js';
import { toImageCopyFile, toImageFile } from '../../test/images.js';
import { MESSAGES, ROLES } from '../constants.js';
import { listMemberLog } from '../db/admin-log.js';
import { insertPlugin } from '../db/plugin-writes.js';
import { findPluginById } from '../db/plugins.js';
import { createSubmission } from '../db/submissions.js';
import {
	findPluginImage, findPluginImageCopy, saveSubmissionImage, toImageCopyKey, toImageKey, toSubmissionImageKey
} from '../storage/images.js';
import { createWorkerApp } from '../worker-app.js';
import { toProposedPluginName } from './review.js';

const { DB: db, IMAGES: images } = env;

// Port of the test server, apart from those of the other test files
const REVIEW_SERVER_PORT = 9013;

// The sign-in links that the test sender received, by address
const sentLinks = new Map();

// The notices that the test notifier received, in order, and whether the next one fails
const sentEmails = [];
let isEmailDown = false;

/**
 * Keeps a notice, or fails as a notifier that met an unexpected error.
 *
 * @param {import('../email.js').Email} email - The notice.
 * @returns {Promise<boolean>} True once kept.
 */
const notify = async (email) => {
	if (isEmailDown) {
		throw new Error('The notifier is down');
	}
	sentEmails.push(email);
	return true;
};

createWorkerApp({
	db, images, authSettings: toTestAuthSettings(sentLinks), notify
}).listen(REVIEW_SERVER_PORT);

const OWNER_EMAIL = toTestEmail('review-owner');
const MEMBER_EMAIL = toTestEmail('review-member');

/**
 * Signs a visitor in, then gives their account a role, as the command of the checklist does.
 *
 * @param {Object} params
 * @param {string} params.email - Their address.
 * @param {string} params.role - Their role.
 * @param {string} params.ip - Their IP address.
 * @returns {Promise<Record<string, string>>} The headers of their requests from the admin.
 */
const signInAs = async ({ email, role, ip }) => {
	const cookie = await signInByLink({ port: REVIEW_SERVER_PORT, sentLinks, email, ip });
	await db.prepare('UPDATE users SET role = ? WHERE email = ?').bind(role, email).run();
	return { Cookie: cookie, Origin: ADMIN_ORIGIN };
};

const OWNER = await signInAs({ email: OWNER_EMAIL, role: ROLES.owner, ip: '192.0.2.41' });
const MEMBER = await signInAs({ email: MEMBER_EMAIL, role: ROLES.member, ip: '192.0.2.42' });
const OWNER_ID = (await db.prepare('SELECT id FROM users WHERE email = ?').bind(OWNER_EMAIL).first()).id;

// The authors of the proposals, written in D1
const LEA = { id: 'review-lea', name: 'Léa Martin', email: toTestEmail('review-lea'), role: ROLES.author };
const TOM = { id: 'review-tom', name: 'Tom Becker', email: toTestEmail('review-tom'), role: ROLES.member };

// The published facts of the plugin credited to Léa
const LEA_FACTS = {
	officialUrl: 'https://lm-audio.example/bitcrusher',
	systems: { linux: ['lv2'], macos: ['vst3', 'au'] },
	price: 'free',
	licence: 'MIT',
	package: 'LM Audio'
};

// The plugin credited to Léa, and its picture on the site
const LEA_PLUGIN = {
	id: 'review-lm-bitcrusher',
	name: 'LM Bitcrusher',
	brand: 'LM Audio',
	description: 'Reduces the bit depth.',
	author: { name: 'Léa Martin', avatarUrl: '' },
	categories: ['Distortion'],
	controlPorts: [{ name: 'Bits', default: 8, min: 1, max: 16 }],
	...LEA_FACTS,
	screenshotUrl: 'https://pedalboards.issoufi.fr/api/images/review-lm-bitcrusher?v=1',
	screenshotCopies: [{ url: 'https://pedalboards.issoufi.fr/api/images/review-lm-bitcrusher/copies/200?v=1', width: 200 }],
	imageWidth: 985,
	imageHeight: 161
};
const LEA_PICTURE = toImageFile({ type: 'image/png', size: 80 });

// A new plugin that Tom proposes
const NEW_FIELDS = {
	name: 'TB Fuzz',
	label: 'Fuzz',
	brand: 'TB Labs',
	version: '1.0',
	uri: '',
	description: 'A fuzz.',
	categories: ['Distortion'],
	author: { name: 'Tom Becker', avatarUrl: '' },
	controlPorts: [{ name: 'Fuzz', default: 0.5, min: 0, max: 1 }]
};
const NEW_PLUGIN_ID = 'review-tb-fuzz';

// Changes that Léa proposes to her plugin
const CHANGES = {
	description: 'Reduces the bit depth and the sample rate.',
	controlPorts: [{ name: 'Bits', default: 8, min: 1, max: 24 }, { name: 'Mix', default: 1, min: 0, max: 1 }]
};

// Facts that Léa proposes to change, of which she removes one
const FACT_CHANGES = {
	officialUrl: 'http://lm-audio.example/new-bitcrusher', systems: { linux: ['lv2', 'vst3'], windows: [] }, licence: null
};

// Ids of the proposals of the tests
const NEW_ID = 'review-new';
const UPDATE_ID = 'review-update';

// Dates of the proposals: Léa sent hers first
const FIRST_DATE = new Date('2026-12-01T10:00:00.000Z');
const SECOND_DATE = new Date('2026-12-02T10:00:00.000Z');

/**
 * Writes a member in D1, as a sign-up does.
 *
 * @param {Object} member - Their id, name, address and role.
 * @returns {Promise<void>} Settles once written.
 */
const insertMember = async ({ id, name, email, role }) => {
	const date = FIRST_DATE.toISOString();
	await db.prepare('INSERT INTO users (id, name, email, createdAt, updatedAt, role) VALUES (?, ?, ?, ?, ?, ?)')
		.bind(id, name, email, date, date, role)
		.run();
};

/**
 * Sends a proposal with its picture, as the route of the members does.
 *
 * @param {Object} params
 * @param {string} params.id - Its id.
 * @param {string} params.authorId - Id of its author.
 * @param {'new' | 'update'} params.kind - Its kind.
 * @param {string} params.pluginId - Id of its plugin.
 * @param {Object} params.fields - Its fields.
 * @param {File | null} [params.image] - Its picture.
 * @param {Date} params.now - Its date.
 * @returns {Promise<Object>} The proposal.
 */
const propose = async ({ id, authorId, kind, pluginId, fields, image = null, now }) => {
	const key = toSubmissionImageKey(id);
	if (image) {
		await saveSubmissionImage({ images, key, image });
	}
	return createSubmission({ db, userId: authorId, submission: { id, kind, pluginId, fields, imageKey: image ? key : null }, now });
};

/**
 * Replaces the changes that Léa proposes with changes of the published facts.
 *
 * @returns {Promise<Object>} The proposal.
 */
const proposeFactChanges = async () => {
	await db.prepare('DELETE FROM submissions WHERE id = ?').bind(UPDATE_ID).run();
	return propose({
		id: UPDATE_ID, authorId: LEA.id, kind: 'update', pluginId: LEA_PLUGIN.id, fields: FACT_CHANGES, now: FIRST_DATE
	});
};

/**
 * Calls the test server as the owner, unless the headers say otherwise, and reads its JSON answer.
 *
 * @param {Object} params
 * @param {string} params.path - Path and query under /api.
 * @param {string} [params.method] - HTTP method, GET by default.
 * @param {unknown} [params.json] - Body, sent as JSON.
 * @param {FormData} [params.form] - Body, sent as a multipart form in place of JSON.
 * @param {Record<string, string>} [params.headers] - Headers, those of the owner by default.
 * @returns {Promise<{ status: number, headers: Headers, body: any }>} The answer.
 */
const callApi = async ({ path, method = 'GET', json, form, headers = OWNER }) => {
	const response = await callServer({
		port: REVIEW_SERVER_PORT,
		path,
		method,
		form,
		body: json === undefined ? undefined : JSON.stringify(json),
		contentType: 'application/json',
		headers
	});
	const isJson = response.headers.get('Content-Type')?.includes('application/json');
	return { status: response.status, headers: response.headers, body: isJson ? await response.json() : await response.arrayBuffer() };
};

/**
 * Sends a decision on a proposal, on the version that the owner read.
 *
 * @param {Object} params
 * @param {string} params.id - Id of the proposal.
 * @param {Object} params.decision - The decision and its note.
 * @param {string} [params.updatedAt] - Date of the version reviewed: the one in D1 by default.
 * @param {Record<string, string>} [params.headers] - Headers, those of the owner by default.
 * @returns {Promise<{ status: number, body: any }>} The answer.
 */
const decide = async ({ id, decision, updatedAt, headers }) => {
	const row = await db.prepare('SELECT updatedAt FROM submissions WHERE id = ?').bind(id).first();
	return callApi({
		path: `/admin/submissions/${id}/decision`, method: 'POST', json: { ...decision, updatedAt: updatedAt ?? row?.updatedAt }, headers
	});
};

/**
 * Sends a decision on a proposal as the admin does when it approves a picture: a multipart form
 * with the copies that the browser made of it.
 *
 * @param {Object} params
 * @param {string} params.id - Id of the proposal.
 * @param {Record<string, string>} params.decision - The decision and its note.
 * @param {Record<string, File>} params.copies - The copies, by the name of their field.
 * @returns {Promise<{ status: number, body: any }>} The answer.
 */
const decideWithCopies = async ({ id, decision, copies }) => {
	const row = await db.prepare('SELECT updatedAt FROM submissions WHERE id = ?').bind(id).first();
	const form = new FormData();
	Object.entries({ ...decision, updatedAt: row.updatedAt }).forEach(([name, value]) => form.append(name, value));
	Object.entries(copies).forEach(([name, file]) => form.append(name, file));
	return callApi({ path: `/admin/submissions/${id}/decision`, method: 'POST', form });
};

/**
 * Reads a proposal from D1.
 *
 * @param {string} id - Its id.
 * @returns {Promise<Record<string, unknown> | null>} Its row.
 */
const readSubmission = id => db.prepare('SELECT status, note, imageKey, decidedAt FROM submissions WHERE id = ?').bind(id).first();

/**
 * Reads the role and the status of a member from D1.
 *
 * @param {string} id - Their id.
 * @returns {Promise<{ role: string, status: string }>} Their role and status.
 */
const readMember = id => db.prepare('SELECT role, status FROM users WHERE id = ?').bind(id).first();

/**
 * Lists the actions that the log keeps about a member, in order.
 *
 * @param {string} memberId - Their id.
 * @returns {Promise<string[]>} The actions.
 */
const readActions = async memberId => (await listMemberLog({ db, memberId })).map(({ action }) => action);

/**
 * Reads the bytes of a picture in the bucket.
 *
 * @param {string} key - Its key.
 * @returns {Promise<Uint8Array | null>} Its bytes, or null when the bucket has none.
 */
const readBytes = async (key) => {
	const object = await images.get(key);
	return object && new Uint8Array(await object.arrayBuffer());
};

/**
 * Reads the bytes of a test picture.
 *
 * @param {File} file - The picture.
 * @returns {Promise<Uint8Array>} Its bytes.
 */
const toBytes = async file => new Uint8Array(await file.arrayBuffer());

beforeEach(async () => {
	await insertMember(LEA);
	await insertMember(TOM);
	await insertPlugin({ db, plugin: LEA_PLUGIN });
	await db.prepare('UPDATE plugins SET memberId = ? WHERE id = ?').bind(LEA.id, LEA_PLUGIN.id).run();
	await images.put(toImageKey(LEA_PLUGIN.id), await LEA_PICTURE.arrayBuffer(), { httpMetadata: { contentType: 'image/png' } });
	await propose({
		id: UPDATE_ID, authorId: LEA.id, kind: 'update', pluginId: LEA_PLUGIN.id, fields: CHANGES, now: FIRST_DATE
	});
	await propose({
		id: NEW_ID,
		authorId: TOM.id,
		kind: 'new',
		pluginId: NEW_PLUGIN_ID,
		fields: NEW_FIELDS,
		image: toImageFile({ type: 'image/webp', size: 96 }),
		now: SECOND_DATE
	});
});

afterEach(async () => {
	sentEmails.length = 0;
	isEmailDown = false;
	// The log keeps its rows: deleting the members forgets them there
	await db.prepare('DELETE FROM plugins WHERE id IN (?, ?)').bind(LEA_PLUGIN.id, NEW_PLUGIN_ID).run();
	await db.prepare('DELETE FROM users WHERE id IN (?, ?)').bind(LEA.id, TOM.id).run();
	await images.delete([
		toImageKey(LEA_PLUGIN.id), toImageKey(NEW_PLUGIN_ID), toSubmissionImageKey(NEW_ID), toSubmissionImageKey(UPDATE_ID),
		...[LEA_PLUGIN.id, NEW_PLUGIN_ID].flatMap(id => [200, 400].map(slot => toImageCopyKey({ imageKey: toImageKey(id), slot })))
	]);
});

afterAll(async () => {
	await db.prepare('DELETE FROM users WHERE email IN (?, ?)').bind(OWNER_EMAIL, MEMBER_EMAIL).run();
});

describe('the checks', () => {
	const REQUESTS = [
		['GET /admin/submissions', { path: '/admin/submissions' }],
		['GET /admin/submissions/counts', { path: '/admin/submissions/counts' }],
		['GET /admin/submissions/:id', { path: `/admin/submissions/${NEW_ID}` }],
		['GET /admin/submissions/:id/image', { path: `/admin/submissions/${NEW_ID}/image` }],
		['POST /admin/submissions/:id/decision', {
			path: `/admin/submissions/${NEW_ID}/decision`, method: 'POST', json: { decision: 'approve', updatedAt: SECOND_DATE.toISOString() }
		}]
	];
	const VISITORS = [
		['a visitor signed out', { Origin: ADMIN_ORIGIN }, 401, MESSAGES.signInToContinue],
		['a member who is not the owner', MEMBER, 403, MESSAGES.roleRequired]
	];
	const CASES = REQUESTS.flatMap(([route, request]) => VISITORS.map(visitor => [route, ...visitor, request]));

	it.each(CASES)('refuses %s to %s, and decides nothing', async (route, visitor, headers, status, msg, request) => {
		const answer = await callApi({ ...request, headers });

		expect(answer.status).toBe(status);
		expect(answer.body).toEqual({ msg });
		expect((await readSubmission(NEW_ID)).status).toBe('pending');
		expect(await findPluginById({ db, id: NEW_PLUGIN_ID })).toBeNull();
	});
});

describe('GET /admin/submissions', () => {
	it('gives the counts and the pending proposals, the oldest first, with their checks', async () => {
		const { status, body } = await callApi({ path: '/admin/submissions' });

		expect(status).toBe(200);
		expect(body.msg).toBe(MESSAGES.reviewQueueFound);
		expect(body.data.counts).toEqual({ pending: 2, changes_requested: 0, approved: 0, rejected: 0 });
		const [update, created] = body.data.submissions;
		expect(update.submission).toMatchObject({
			id: UPDATE_ID, kind: 'update', pluginId: LEA_PLUGIN.id, fields: CHANGES, hasImage: false, status: 'pending',
			author: { id: LEA.id, name: 'Léa Martin', role: 'author', status: 'active' }
		});
		expect(update.submission).not.toHaveProperty('imageKey');
		expect(update.plugin).toMatchObject({ _id: LEA_PLUGIN.id, name: 'LM Bitcrusher' });
		expect(update.checks.map(({ id, status: result }) => [id, result]))
			.toEqual([['controls', 'pass'], ['id', 'pass'], ['author', 'pass'], ['picture', 'none']]);
		expect(created.submission).toMatchObject({ id: NEW_ID, kind: 'new', hasImage: true, author: { id: TOM.id, role: 'member' } });
		expect(created.plugin).toBeNull();
		expect(created.checks.at(-1)).toEqual({ id: 'picture', status: 'pass', type: 'image/webp', size: 96 });
	});

	it('pauses the open proposals of a suspended member', async () => {
		await db.prepare("UPDATE users SET status = 'suspended' WHERE id = ?").bind(TOM.id).run();

		const { body } = await callApi({ path: '/admin/submissions' });

		expect(body.data.counts.pending).toBe(1);
		expect(body.data.submissions.map(({ submission }) => submission.id)).toEqual([UPDATE_ID]);
	});

	it('lists a tab of answered proposals without checks', async () => {
		await decide({ id: NEW_ID, decision: { decision: 'reject', note: 'Not a plugin.' } });

		const { body } = await callApi({ path: '/admin/submissions?status=rejected' });

		expect(body.data.counts).toEqual({ pending: 1, changes_requested: 0, approved: 0, rejected: 1 });
		expect(body.data.submissions).toHaveLength(1);
		expect(body.data.submissions[0].submission).toMatchObject({ id: NEW_ID, status: 'rejected', note: 'Not a plugin.' });
		expect(body.data.submissions[0].checks).toBeNull();
	});

	it.each(['deleted', 'PENDING'])('refuses the tab %s', async (tab) => {
		const { status } = await callApi({ path: `/admin/submissions?status=${tab}` });

		expect(status).toBe(400);
	});
});

describe('GET /admin/submissions/counts', () => {
	it('gives the counts alone, without the paused proposals', async () => {
		await db.prepare("UPDATE users SET status = 'suspended' WHERE id = ?").bind(TOM.id).run();

		const { status, body } = await callApi({ path: '/admin/submissions/counts' });

		expect(status).toBe(200);
		expect(body).toEqual({
			msg: MESSAGES.reviewCountsFound, data: { pending: 1, changes_requested: 0, approved: 0, rejected: 0 }
		});
	});
});

describe('GET /admin/submissions/:id', () => {
	it('gives the proposal, its plugin, its checks, its author with their plugins and the next one', async () => {
		const { status, body } = await callApi({ path: `/admin/submissions/${UPDATE_ID}` });

		expect(status).toBe(200);
		expect(body.data.submission).toMatchObject({ id: UPDATE_ID, author: { id: LEA.id, name: 'Léa Martin', pluginCount: 1 } });
		expect(body.data.plugin).toMatchObject({ _id: LEA_PLUGIN.id, description: 'Reduces the bit depth.' });
		expect(body.data.checks).toHaveLength(4);
		expect(body.data.nextId).toBe(NEW_ID);
	});

	it('has no next proposal past the last one', async () => {
		await decide({ id: UPDATE_ID, decision: { decision: 'reject', note: 'No.' } });

		const { body } = await callApi({ path: `/admin/submissions/${NEW_ID}` });

		expect(body.data.nextId).toBeNull();
	});

	it('answers 404 for an unknown proposal', async () => {
		const { status, body } = await callApi({ path: '/admin/submissions/unknown' });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.submissionNotFound });
	});
});

describe('GET /admin/submissions/:id/image', () => {
	it('gives the proposed picture to the owner alone, never to a cache', async () => {
		const { status, headers, body } = await callApi({ path: `/admin/submissions/${NEW_ID}/image` });

		expect(status).toBe(200);
		expect(headers.get('Content-Type')).toBe('image/webp');
		expect(headers.get('Cache-Control')).toBe('private, no-store');
		expect(new Uint8Array(body)).toEqual(await readBytes(toSubmissionImageKey(NEW_ID)));
	});

	it('answers 404 for a proposal without a picture', async () => {
		const { status } = await callApi({ path: `/admin/submissions/${UPDATE_ID}/image` });

		expect(status).toBe(404);
	});
});

describe('POST /admin/submissions/:id/decision', () => {
	it('approves a new plugin: plugin, picture, author role and log together', async () => {
		const proposedBytes = await readBytes(toSubmissionImageKey(NEW_ID));

		const { status, body } = await decide({ id: NEW_ID, decision: { decision: 'approve', note: 'ignored' } });

		expect(status).toBe(200);
		expect(body.msg).toBe(MESSAGES.submissionDecided);
		expect(body.data.submission).toMatchObject({ id: NEW_ID, status: 'approved', note: null, hasImage: false });
		expect(body.data.nextId).toBe(UPDATE_ID);
		const plugin = await findPluginById({ db, id: NEW_PLUGIN_ID });
		expect(plugin).toMatchObject({ _id: NEW_PLUGIN_ID, name: 'TB Fuzz', brand: 'TB Labs', controlPorts: NEW_FIELDS.controlPorts });
		expect(plugin.screenshotUrl).toMatch(/^https:\/\/pedalboards\.issoufi\.fr\/api\/images\/review-tb-fuzz\?v=\d+$/);
		const credited = await db.prepare('SELECT memberId FROM plugins WHERE id = ?').bind(NEW_PLUGIN_ID).first();
		expect(credited.memberId).toBe(TOM.id);
		expect(await readBytes(toImageKey(NEW_PLUGIN_ID))).toEqual(proposedBytes);
		expect((await findPluginImage({ images, id: NEW_PLUGIN_ID })).httpMetadata.contentType).toBe('image/webp');
		expect(await readBytes(toSubmissionImageKey(NEW_ID))).toBeNull();
		expect(await readSubmission(NEW_ID)).toMatchObject({ status: 'approved', imageKey: null });
		expect(await readMember(TOM.id)).toEqual({ role: 'author', status: 'active' });
		expect(await readActions(TOM.id)).toEqual(['approve', 'make_author']);
		const [entry] = await listMemberLog({ db, memberId: TOM.id });
		expect(entry).toMatchObject({ actorId: OWNER_ID, submissionId: NEW_ID, pluginId: NEW_PLUGIN_ID });
	});

	it('tells the author of a new plugin by email that it is live, and that they are an author now', async () => {
		await decide({ id: NEW_ID, decision: { decision: 'approve' } });

		expect(sentEmails).toHaveLength(1);
		const [email] = sentEmails;
		expect(email).toMatchObject({ to: TOM.email, subject: 'TB Fuzz is live on Pedalboards' });
		expect(email.text).toContain('You are now a plugin author');
		expect(email.text).toContain('See it on the site: https://pedalboards.issoufi.fr/plugin/review-tb-fuzz');
	});

	it('tells an author by email that their changes are live, under the name of their plugin', async () => {
		await decide({ id: UPDATE_ID, decision: { decision: 'approve' } });

		expect(sentEmails.map(({ to, subject }) => ({ to, subject })))
			.toEqual([{ to: LEA.email, subject: 'Your changes to LM Bitcrusher are live' }]);
		expect(sentEmails[0].text).not.toContain('plugin author');
	});

	it('sends the note of a request for changes, with the proposal to fix', async () => {
		await decide({ id: NEW_ID, decision: { decision: 'ask_changes', note: 'Add the Tone control.' } });

		const [email] = sentEmails;
		expect(email).toMatchObject({ to: TOM.email, subject: 'Changes asked on your plugin TB Fuzz' });
		expect(email.text).toContain('> Add the Tone control.');
		expect(email.text).toContain('https://admin.pedalboards.issoufi.fr/my-plugins/proposals/review-new');
	});

	it('names the update in a request for changes to a live plugin', async () => {
		await decide({ id: UPDATE_ID, decision: { decision: 'ask_changes', note: 'Add the Tone control.' } });

		const [email] = sentEmails;
		expect(email).toMatchObject({ to: LEA.email, subject: 'Changes asked on your update of LM Bitcrusher' });
		expect(email.text).toContain('The owner asked for changes to your update of LM Bitcrusher\n');
	});

	it('keeps the decision when its email cannot be sent', async () => {
		isEmailDown = true;
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});

		const { status } = await decide({ id: UPDATE_ID, decision: { decision: 'reject', note: 'No.' } });

		expect(status).toBe(200);
		expect((await readSubmission(UPDATE_ID)).status).toBe('rejected');
		expect(log).toHaveBeenCalledWith('The email of the decision on review-update could not be written: The notifier is down');
		log.mockRestore();
	});

	it('approves changes: the fields change, the others and the picture stay, the author keeps their role', async () => {
		const { status } = await decide({ id: UPDATE_ID, decision: { decision: 'approve' } });

		expect(status).toBe(200);
		expect(await findPluginById({ db, id: LEA_PLUGIN.id })).toMatchObject({
			...LEA_FACTS, name: 'LM Bitcrusher', brand: 'LM Audio', description: CHANGES.description, controlPorts: CHANGES.controlPorts,
			screenshotUrl: LEA_PLUGIN.screenshotUrl, screenshotCopies: LEA_PLUGIN.screenshotCopies,
			imageWidth: LEA_PLUGIN.imageWidth, imageHeight: LEA_PLUGIN.imageHeight
		});
		expect(await readBytes(toImageKey(LEA_PLUGIN.id))).toEqual(await toBytes(LEA_PICTURE));
		expect(await readActions(LEA.id)).toEqual(['approve']);
	});

	it('approves changes of the published facts, and leaves the ones that the proposal does not name', async () => {
		await proposeFactChanges();

		const { status } = await decide({ id: UPDATE_ID, decision: { decision: 'approve' } });

		expect(status).toBe(200);
		expect(await findPluginById({ db, id: LEA_PLUGIN.id })).toMatchObject({
			...LEA_FACTS, ...FACT_CHANGES, description: LEA_PLUGIN.description
		});
	});

	it.each(['reject', 'ask_changes'])('leaves the published facts as they are after the decision %s', async decision => {
		await proposeFactChanges();

		const { status } = await decide({ id: UPDATE_ID, decision: { decision, note: 'Not this page.' } });

		expect(status).toBe(200);
		expect(await findPluginById({ db, id: LEA_PLUGIN.id })).toMatchObject(LEA_FACTS);
	});

	it('approves a new plugin with its published facts, the ones left empty unknown', async () => {
		await db.prepare('DELETE FROM submissions WHERE id = ?').bind(NEW_ID).run();
		const facts = { ...LEA_FACTS, licence: null, package: null };
		await propose({
			id: NEW_ID,
			authorId: TOM.id,
			kind: 'new',
			pluginId: NEW_PLUGIN_ID,
			fields: { ...NEW_FIELDS, ...facts },
			image: toImageFile({ type: 'image/webp', size: 96 }),
			now: SECOND_DATE
		});

		const { status } = await decide({ id: NEW_ID, decision: { decision: 'approve' } });

		expect(status).toBe(200);
		expect(await findPluginById({ db, id: NEW_PLUGIN_ID })).toMatchObject(facts);
	});

	it('approves a new picture of a plugin in place of the former one, without its copies nor its size', async () => {
		const picture = toImageFile({ type: 'image/jpeg', size: 120 });
		await db.prepare('DELETE FROM submissions WHERE id = ?').bind(UPDATE_ID).run();
		await propose({
			id: UPDATE_ID, authorId: LEA.id, kind: 'update', pluginId: LEA_PLUGIN.id, fields: {}, image: picture, now: FIRST_DATE
		});

		const { status } = await decide({ id: UPDATE_ID, decision: { decision: 'approve' } });

		expect(status).toBe(200);
		expect(await readBytes(toImageKey(LEA_PLUGIN.id))).toEqual(await toBytes(picture));
		const plugin = await findPluginById({ db, id: LEA_PLUGIN.id });
		expect(plugin.screenshotUrl).not.toBe(LEA_PLUGIN.screenshotUrl);
		expect(plugin.screenshotCopies).toEqual([]);
		expect(plugin).toMatchObject({ imageWidth: null, imageHeight: null });
	});

	it('approves a new plugin with the size of its picture, sent as JSON without copies', async () => {
		const { status } = await decide({ id: NEW_ID, decision: { decision: 'approve', imageWidth: 261, imageHeight: 430 } });

		expect(status).toBe(200);
		expect(await findPluginById({ db, id: NEW_PLUGIN_ID })).toMatchObject({ imageWidth: 261, imageHeight: 430, screenshotCopies: [] });
	});

	it.each([['ask_changes', 'changes_requested'], ['reject', 'rejected']])(
		'answers %s with its note, logged, and changes no plugin',
		async (decision, savedStatus) => {
			const { status, body } = await decide({ id: NEW_ID, decision: { decision, note: '  Add the Tone control.  ' } });

			expect(status).toBe(200);
			expect(body.data.submission).toMatchObject({ status: savedStatus, note: 'Add the Tone control.', hasImage: true });
			expect(await findPluginById({ db, id: NEW_PLUGIN_ID })).toBeNull();
			expect(await readBytes(toSubmissionImageKey(NEW_ID))).not.toBeNull();
			expect(await readMember(TOM.id)).toEqual({ role: 'member', status: 'active' });
			expect(await readActions(TOM.id)).toEqual([decision]);
		}
	);

	it.each(['ask_changes', 'reject'])('refuses %s without a note, and sends no email', async (decision) => {
		const { status } = await decide({ id: NEW_ID, decision: { decision, note: ' ' } });

		expect(status).toBe(400);
		expect((await readSubmission(NEW_ID)).status).toBe('pending');
		expect(sentEmails).toEqual([]);
	});

	it('refuses a decision on a proposal already answered', async () => {
		await decide({ id: NEW_ID, decision: { decision: 'reject', note: 'No.' } });

		const { status, body } = await decide({ id: NEW_ID, decision: { decision: 'approve' } });

		expect(status).toBe(409);
		expect(body).toEqual({ msg: MESSAGES.submissionNotPending });
		expect(await findPluginById({ db, id: NEW_PLUGIN_ID })).toBeNull();
	});

	it('refuses a decision on a version that the author replaced', async () => {
		const { status, body } = await decide({ id: NEW_ID, decision: { decision: 'approve' }, updatedAt: FIRST_DATE.toISOString() });

		expect(status).toBe(409);
		expect(body).toEqual({ msg: MESSAGES.submissionChanged });
		expect(await findPluginById({ db, id: NEW_PLUGIN_ID })).toBeNull();
		expect(await readActions(TOM.id)).toEqual([]);
	});

	it('refuses a decision on a proposal of a suspended member', async () => {
		await db.prepare("UPDATE users SET status = 'suspended' WHERE id = ?").bind(TOM.id).run();

		const { status, body } = await decide({ id: NEW_ID, decision: { decision: 'approve' } });

		expect(status).toBe(409);
		expect(body).toEqual({ msg: MESSAGES.authorSuspended });
		expect(await findPluginById({ db, id: NEW_PLUGIN_ID })).toBeNull();
	});

	it('refuses a new plugin whose id a plugin took since, and leaves its picture alone', async () => {
		const takenPicture = toImageFile({ type: 'image/gif', size: 70 });
		await insertPlugin({ db, plugin: { ...NEW_FIELDS, id: NEW_PLUGIN_ID, name: 'Taken' } });
		await images.put(toImageKey(NEW_PLUGIN_ID), await takenPicture.arrayBuffer(), { httpMetadata: { contentType: 'image/gif' } });

		const { status, body } = await decide({ id: NEW_ID, decision: { decision: 'approve' } });

		expect(status).toBe(409);
		expect(body).toEqual({ msg: MESSAGES.pluginExists });
		expect((await findPluginById({ db, id: NEW_PLUGIN_ID })).name).toBe('Taken');
		expect(await readBytes(toImageKey(NEW_PLUGIN_ID))).toEqual(await toBytes(takenPicture));
		expect(await readSubmission(NEW_ID)).toMatchObject({ status: 'pending' });
		expect(await readActions(TOM.id)).toEqual([]);
	});

	it('refuses changes to a plugin credited to someone else since, and puts its picture back', async () => {
		const picture = toImageFile({ type: 'image/jpeg', size: 120 });
		await db.prepare('DELETE FROM submissions WHERE id = ?').bind(UPDATE_ID).run();
		await propose({
			id: UPDATE_ID, authorId: LEA.id, kind: 'update', pluginId: LEA_PLUGIN.id, fields: { label: 'Crush' }, image: picture, now: FIRST_DATE
		});
		await db.prepare('UPDATE plugins SET memberId = ? WHERE id = ?').bind(TOM.id, LEA_PLUGIN.id).run();
		const pluginBefore = await findPluginById({ db, id: LEA_PLUGIN.id });

		const { status, body } = await decide({ id: UPDATE_ID, decision: { decision: 'approve' } });

		expect(status).toBe(409);
		expect(body).toEqual({ msg: MESSAGES.pluginGone });
		expect(await readBytes(toImageKey(LEA_PLUGIN.id))).toEqual(await toBytes(LEA_PICTURE));
		expect(await findPluginById({ db, id: LEA_PLUGIN.id })).toEqual(pluginBefore);
		expect(await readSubmission(UPDATE_ID)).toMatchObject({ status: 'pending' });
		expect(await readBytes(toSubmissionImageKey(UPDATE_ID))).not.toBeNull();
		expect(await readActions(LEA.id)).toEqual([]);
	});

	it('approves a new plugin with the copies of its picture, under the version of the picture', async () => {
		const small = toImageCopyFile({ width: 200 });
		const large = toImageCopyFile({ width: 400, size: 90 });

		const { status } = await decideWithCopies({
			id: NEW_ID, decision: { decision: 'approve' }, copies: { imageCopy200: small, imageCopy400: large }
		});

		expect(status).toBe(200);
		const plugin = await findPluginById({ db, id: NEW_PLUGIN_ID });
		const version = new URL(plugin.screenshotUrl).searchParams.get('v');
		expect(plugin.screenshotCopies).toEqual([
			{ url: `https://pedalboards.issoufi.fr/api/images/${NEW_PLUGIN_ID}/copies/200?v=${version}`, width: 200 },
			{ url: `https://pedalboards.issoufi.fr/api/images/${NEW_PLUGIN_ID}/copies/400?v=${version}`, width: 400 }
		]);
		const largeCopy = await findPluginImageCopy({ images, id: NEW_PLUGIN_ID, slot: 400 });
		expect(largeCopy.httpMetadata.contentType).toBe('image/webp');
		expect(largeCopy.size).toBe(large.size);
		expect(await readSubmission(NEW_ID)).toMatchObject({ status: 'approved', imageKey: null });
	});

	it('replaces the copies and the size of the former picture with those of the approved one', async () => {
		await images.put(toImageCopyKey({ imageKey: toImageKey(LEA_PLUGIN.id), slot: 400 }), new Uint8Array(12));
		const picture = toImageFile({ type: 'image/png', size: 100 });
		await db.prepare('DELETE FROM submissions WHERE id = ?').bind(UPDATE_ID).run();
		await propose({
			id: UPDATE_ID, authorId: LEA.id, kind: 'update', pluginId: LEA_PLUGIN.id, fields: {}, image: picture, now: FIRST_DATE
		});

		const { status } = await decideWithCopies({
			id: UPDATE_ID,
			decision: { decision: 'approve', imageWidth: '150', imageHeight: '247' },
			copies: { imageCopy200: toImageCopyFile({ width: 150 }) }
		});

		expect(status).toBe(200);
		const plugin = await findPluginById({ db, id: LEA_PLUGIN.id });
		expect(plugin).toMatchObject({ imageWidth: 150, imageHeight: 247 });
		expect(plugin.screenshotCopies).toEqual([{ url: expect.stringContaining(`/api/images/${LEA_PLUGIN.id}/copies/200?v=`), width: 150 }]);
		expect(await findPluginImageCopy({ images, id: LEA_PLUGIN.id, slot: 200 })).not.toBeNull();
		expect(await findPluginImageCopy({ images, id: LEA_PLUGIN.id, slot: 400 })).toBeNull();
	});

	it('puts the former copies back when the approval meets a change', async () => {
		const formerCopyKey = toImageCopyKey({ imageKey: toImageKey(LEA_PLUGIN.id), slot: 200 });
		await images.put(formerCopyKey, new Uint8Array(12), { httpMetadata: { contentType: 'image/webp' } });
		await db.prepare('DELETE FROM submissions WHERE id = ?').bind(UPDATE_ID).run();
		await propose({
			id: UPDATE_ID, authorId: LEA.id, kind: 'update', pluginId: LEA_PLUGIN.id, fields: {}, image: toImageFile({ size: 100 }), now: FIRST_DATE
		});
		await db.prepare('UPDATE plugins SET memberId = ? WHERE id = ?').bind(TOM.id, LEA_PLUGIN.id).run();

		const { status } = await decideWithCopies({
			id: UPDATE_ID,
			decision: { decision: 'approve', imageWidth: '300', imageHeight: '200' },
			copies: { imageCopy200: toImageCopyFile({ width: 200 }), imageCopy400: toImageCopyFile({ width: 300 }) }
		});

		expect(status).toBe(409);
		expect(await readBytes(formerCopyKey)).toEqual(new Uint8Array(12));
		expect(await findPluginImageCopy({ images, id: LEA_PLUGIN.id, slot: 400 })).toBeNull();
		expect(await readBytes(toImageKey(LEA_PLUGIN.id))).toEqual(await toBytes(LEA_PICTURE));
		expect(await findPluginById({ db, id: LEA_PLUGIN.id })).toMatchObject({
			screenshotCopies: LEA_PLUGIN.screenshotCopies, imageWidth: LEA_PLUGIN.imageWidth, imageHeight: LEA_PLUGIN.imageHeight
		});
	});

	it.each([
		['copies of a proposal without a picture', UPDATE_ID, { decision: 'approve' }],
		['copies with a request for changes', NEW_ID, { decision: 'ask_changes', note: 'Add the Tone control.' }],
		['copies with a rejection', NEW_ID, { decision: 'reject', note: 'No.' }]
	])('answers 400 to %s, and decides nothing', async (_case, id, decision) => {
		const { status, body } = await decideWithCopies({ id, decision, copies: { imageCopy200: toImageCopyFile() } });

		expect(status).toBe(400);
		expect(body).toEqual({ msg: MESSAGES.invalidInput });
		expect(await readSubmission(id)).toMatchObject({ status: 'pending' });
	});

	it.each([
		['a size of a proposal without a picture', UPDATE_ID, { decision: 'approve', imageWidth: 261, imageHeight: 430 }],
		['a size with a rejection', NEW_ID, { decision: 'reject', note: 'No.', imageWidth: 261, imageHeight: 430 }],
		['a width of 0', NEW_ID, { decision: 'approve', imageWidth: 0, imageHeight: 430 }],
		['a height with decimals', NEW_ID, { decision: 'approve', imageWidth: 261, imageHeight: 430.5 }],
		['a width in a text that is no number', NEW_ID, { decision: 'approve', imageWidth: 'wide', imageHeight: 430 }],
		['a null height', NEW_ID, { decision: 'approve', imageWidth: 261, imageHeight: null }],
		['a width alone', NEW_ID, { decision: 'approve', imageWidth: 261 }]
	])('answers 400 to %s, and decides nothing', async (_case, id, decision) => {
		const { status, body } = await decide({ id, decision });

		expect(status).toBe(400);
		expect(body).toEqual({ msg: MESSAGES.invalidInput });
		expect(await readSubmission(id)).toMatchObject({ status: 'pending' });
		expect(await findPluginById({ db, id: NEW_PLUGIN_ID })).toBeNull();
	});

	it('answers 400 to a copy that is not a WebP image of its slot, and decides nothing', async () => {
		const { status } = await decideWithCopies({
			id: NEW_ID, decision: { decision: 'approve' }, copies: { imageCopy200: toImageCopyFile({ width: 400 }) }
		});

		expect(status).toBe(400);
		expect(await findPluginById({ db, id: NEW_PLUGIN_ID })).toBeNull();
		expect(await readSubmission(NEW_ID)).toMatchObject({ status: 'pending' });
	});

	it('takes a decision sent as a multipart form without copies', async () => {
		const { status } = await decideWithCopies({ id: NEW_ID, decision: { decision: 'reject', note: 'No.' }, copies: {} });

		expect(status).toBe(200);
		expect(await readSubmission(NEW_ID)).toMatchObject({ status: 'rejected', note: 'No.' });
	});

	it('refuses a new plugin whose picture is gone from the bucket', async () => {
		await images.delete(toSubmissionImageKey(NEW_ID));

		const { status, body } = await decide({ id: NEW_ID, decision: { decision: 'approve' } });

		expect(status).toBe(409);
		expect(body).toEqual({ msg: MESSAGES.submissionImageMissing });
		expect(await findPluginById({ db, id: NEW_PLUGIN_ID })).toBeNull();
	});

	it('answers 404 for an unknown proposal', async () => {
		const { status } = await callApi({
			path: '/admin/submissions/unknown/decision', method: 'POST', json: { decision: 'approve', updatedAt: FIRST_DATE.toISOString() }
		});

		expect(status).toBe(404);
	});
});

describe('the log', () => {
	it('keeps its rows, and forgets a deleted member while keeping what happened', async () => {
		await decide({ id: NEW_ID, decision: { decision: 'reject', note: 'No.' } });

		await expect(db.prepare('DELETE FROM admin_log WHERE memberId = ?').bind(TOM.id).run()).rejects.toThrow(/append-only/);
		await expect(db.prepare("UPDATE admin_log SET action = 'approve' WHERE memberId = ?").bind(TOM.id).run())
			.rejects.toThrow(/append-only/);

		await db.prepare('DELETE FROM users WHERE id = ?').bind(TOM.id).run();
		const forgotten = await db.prepare('SELECT action, memberId, submissionId, pluginId FROM admin_log WHERE pluginId = ?')
			.bind(NEW_PLUGIN_ID)
			.all();
		expect(forgotten.results).toContainEqual({ action: 'reject', memberId: null, submissionId: null, pluginId: NEW_PLUGIN_ID });
	});
});

describe('toProposedPluginName', () => {
	const SUBMISSION = { pluginId: 'lm-bitcrusher', fields: { name: '  LM Crusher  ' } };

	it('gives the name that the proposal sets, trimmed', () => {
		expect(toProposedPluginName({ submission: SUBMISSION, plugin: { name: 'LM Bitcrusher' } })).toBe('LM Crusher');
	});

	it.each([
		['no name', {}],
		['a blank name', { name: ' ' }],
		['a name of another type', { name: 7 }]
	])('gives the name of the live plugin for a proposal with %s', (title, fields) => {
		expect(toProposedPluginName({ submission: { ...SUBMISSION, fields }, plugin: { name: 'LM Bitcrusher' } })).toBe('LM Bitcrusher');
	});

	it.each([undefined, {}, { name: '' }])('gives the id without a name, nor a plugin with one (%j)', (plugin) => {
		expect(toProposedPluginName({ submission: { ...SUBMISSION, fields: null }, plugin })).toBe('lm-bitcrusher');
	});
});
