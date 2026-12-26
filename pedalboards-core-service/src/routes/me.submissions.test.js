// Tests of the routes of the proposals, src/routes/submissions.js, as src/routes/me.js mounts them:
// through a test server, with members signed in by a sign-in link, and the read and image routes
// of the site, which no proposal may change before its approval.
import { env } from 'cloudflare:workers';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
	ADMIN_ORIGIN, cleanAccounts, sendJson, SITE_ORIGIN, signInByLink, toTestAuthSettings, toTestEmail
} from '../../test/accounts.js';
import { callServer } from '../../test/call-server.js';
import { toImageFile } from '../../test/images.js';
import { createApp } from '../app.js';
import { createAuth } from '../auth.js';
import { MAX_KEPT_SUBMISSIONS, MESSAGES, SUBMISSION_STATUSES } from '../constants.js';
import { insertPlugin } from '../db/plugin-writes.js';
import { MAX_PROPOSED_TEXT_LENGTHS } from '../proposal-limits.js';
import { toSubmissionImageKey } from '../storage/images.js';
import { createAuthRouter } from './auth.js';
import { createImageRouter } from './images.js';
import { createMeRouter } from './me.js';
import { createReadRouter } from './read.js';

const { DB: db, IMAGES: images } = env;

// Port of the test server, apart from those of the other test files
const SUBMISSIONS_SERVER_PORT = 9012;

const SUBMISSIONS_PATH = '/me/submissions';

// The plugin credited to Léa, and a plugin of the owner from the seed of the catalogue
const LEA_PLUGIN = {
	id: 'submissions-lm-bitcrusher',
	name: 'LM Bitcrusher',
	brand: 'LM Audio',
	description: 'Crushes the bits.',
	author: { name: 'Léa Martin', avatarUrl: '' },
	categories: ['Distortion'],
	controlPorts: [{ name: 'Bits', default: 8, min: 1, max: 16 }],
	officialUrl: 'https://lm-audio.example/bitcrusher',
	systems: { linux: ['lv2'], macos: ['vst3', 'au'] },
	price: 'free',
	licence: 'MIT',
	package: null
};
const OWNER_PLUGIN_ID = 'abgate';

// The plugin form of the admin, as it sends a new plugin
const NEW_PLUGIN_FORM = {
	name: 'LM Tape Echo',
	label: 'Tape Echo',
	brand: 'LM Audio',
	version: '1:1.2-0',
	uri: '',
	description: 'A tape delay.',
	categories: 'Delay',
	author: '{"name":"Léa Martin","avatarUrl":""}',
	controlPorts: '[{"name":"Time","default":350,"min":20,"max":2000}]'
};
const NEW_PLUGIN_ID = 'lm-tape-echo';

// The published facts of the form, and the same ones as a proposal keeps them
const FACTS_FORM = {
	officialUrl: 'https://lm-audio.example/tape-echo',
	systems: '{"linux":["lv2"],"windows":[]}',
	price: 'paid',
	licence: '',
	package: 'LM Audio'
};
const FACTS = { ...FACTS_FORM, systems: { linux: ['lv2'], windows: [] }, licence: null };

// Facts that the API refuses, by field: another scheme, no scheme, and values out of the lists
const BAD_FACTS = [
	['officialUrl', 'javascript:alert(1)'],
	['officialUrl', 'lm-audio.example/tape-echo'],
	['systems', '{"beos":["lv2"]}'],
	['systems', '{"linux":["au"]}'],
	['price', '9.99']
];

// The sign-in links that the test sender received, by address
const sentLinks = new Map();

const auth = createAuth({ db, settings: toTestAuthSettings(sentLinks) });

createApp(
	createAuthRouter(auth),
	createMeRouter({ db, images, auth, origins: [SITE_ORIGIN, ADMIN_ORIGIN] }),
	createReadRouter({ db, publicOrigin: SITE_ORIGIN }),
	createImageRouter(images)
).listen(SUBMISSIONS_SERVER_PORT);

/** Members of the tests, by first name: their address, their IP address and their role */
const MEMBERS = {
	lea: { email: toTestEmail('submissions-lea'), ip: '192.0.2.41', role: 'author' },
	max: { email: toTestEmail('submissions-max'), ip: '192.0.2.42', role: 'member' },
	owner: { email: toTestEmail('submissions-owner'), ip: '192.0.2.43', role: 'owner' },
	zoe: { email: toTestEmail('submissions-zoe'), ip: '192.0.2.44', role: 'member' }
};

/** Cookie headers and ids of the members once signed in, by first name */
const signedIn = {};

/**
 * Builds a multipart form.
 *
 * @param {Object} params
 * @param {Record<string, string>} [params.fields] - Text fields.
 * @param {File} [params.image] - Picture, if any.
 * @returns {FormData} The form.
 */
const toForm = ({ fields = {}, image } = {}) => {
	const form = new FormData();
	Object.entries(fields).forEach(([name, value]) => form.append(name, value));
	if (image) {
		form.append('image', image);
	}
	return form;
};

/**
 * Calls a route of the proposals as a member, from a page of the admin.
 *
 * @param {Object} params
 * @param {string} [params.member] - First name of the member; signed out without one.
 * @param {string} [params.path] - Path under /api.
 * @param {string} [params.method] - Method, `GET` by default.
 * @param {FormData} [params.form] - Multipart form.
 * @param {string} [params.origin] - Origin of the page, the admin by default.
 * @returns {Promise<{ status: number, body: Object }>} The status and the JSON body.
 */
const call = async ({ member, path = SUBMISSIONS_PATH, method = 'GET', form, origin = ADMIN_ORIGIN }) => {
	const headers = { Origin: origin, ...(member ? { Cookie: signedIn[member].cookie } : {}) };
	const response = await callServer({ port: SUBMISSIONS_SERVER_PORT, path, method, form, headers });
	return { status: response.status, body: await response.json() };
};

/**
 * Proposes a new plugin as a member, with a picture.
 *
 * @param {Object} params
 * @param {string} params.member - First name of the member.
 * @param {Record<string, string>} [params.fields] - Fields that change the form of NEW_PLUGIN_FORM.
 * @returns {Promise<{ status: number, body: Object }>} The response.
 */
const proposeNewPlugin = ({ member, fields = {} }) => call({
	member, method: 'POST', form: toForm({ fields: { ...NEW_PLUGIN_FORM, ...fields }, image: toImageFile() })
});

/**
 * Sets the status of a proposal, as the decision of the owner will (#298).
 *
 * @param {Object} params
 * @param {string} params.id - Id of the proposal.
 * @param {string} params.status - Its new status.
 * @param {string | null} [params.note] - Note of the owner.
 * @returns {Promise<void>} Resolves once it is set.
 */
const decide = async ({ id, status, note = null }) => {
	await db.prepare('UPDATE submissions SET status = ?, note = ?, decidedAt = ? WHERE id = ?')
		.bind(status, note, new Date().toISOString(), id)
		.run();
};

/**
 * Reads a plugin as the site does.
 *
 * @param {string} id - Id of the plugin.
 * @returns {Promise<{ status: number, body: Object }>} The response of the read route.
 */
const readPluginOnSite = async id => {
	const response = await callServer({ port: SUBMISSIONS_SERVER_PORT, path: `/plugin/${id}`, headers: { Origin: SITE_ORIGIN } });
	return { status: response.status, body: await response.json() };
};

beforeAll(async () => {
	for (const [name, { email, ip, role }] of Object.entries(MEMBERS)) {
		const cookie = await signInByLink({ port: SUBMISSIONS_SERVER_PORT, sentLinks, email, ip });
		const { id } = await db.prepare('UPDATE users SET role = ? WHERE email = ? RETURNING id').bind(role, email).first();
		signedIn[name] = { cookie, id };
	}
	await insertPlugin({ db, plugin: LEA_PLUGIN });
	await db.prepare('UPDATE plugins SET memberId = ? WHERE id = ?').bind(signedIn.lea.id, LEA_PLUGIN.id).run();
});

afterEach(async () => {
	const { results } = await db.prepare('SELECT id FROM submissions').all();
	await images.delete(results.map(({ id }) => toSubmissionImageKey(id)));
	await db.prepare('DELETE FROM submissions').run();
});

afterAll(async () => {
	await db.prepare('DELETE FROM plugins WHERE id = ?').bind(LEA_PLUGIN.id).run();
	await cleanAccounts(db);
});

describe('the checks of the proposals', () => {
	it('asks a visitor signed out to sign in', async () => {
		expect(await call({})).toEqual({ status: 401, body: { msg: MESSAGES.signInToContinue } });
	});

	it('refuses the owner, who adds plugins in the admin', async () => {
		expect(await call({ member: 'owner' })).toEqual({ status: 403, body: { msg: MESSAGES.roleRequired } });
		expect((await proposeNewPlugin({ member: 'owner' })).status).toBe(403);
	});

	it('refuses a proposal from a page of another site', async () => {
		const response = await call({
			member: 'max', method: 'POST', form: toForm({ fields: NEW_PLUGIN_FORM, image: toImageFile() }), origin: 'https://other.example'
		});

		expect(response).toEqual({ status: 403, body: { msg: MESSAGES.otherSiteRefused } });
	});
});

describe('GET /me/submissions', () => {
	it('gives the plugins credited to the member and their proposals', async () => {
		const { body: { data: proposal } } = await proposeNewPlugin({ member: 'lea' });

		const { status, body } = await call({ member: 'lea' });

		expect(status).toBe(200);
		expect(body.data.plugins).toEqual([expect.objectContaining({ _id: LEA_PLUGIN.id, name: 'LM Bitcrusher', liveSince: null })]);
		expect(body.data.plugins[0]).not.toHaveProperty('memberId');
		expect(body.data.submissions).toEqual([proposal]);
	});

	it('gives empty lists to a member who proposed nothing', async () => {
		expect((await call({ member: 'max' })).body.data).toEqual({ plugins: [], submissions: [] });
	});
});

describe('POST /me/submissions, a new plugin', () => {
	it('sends the plugin for review, and changes nothing on the site', async () => {
		const { status, body } = await proposeNewPlugin({ member: 'max' });

		expect(status).toBe(201);
		expect(body.data).toMatchObject({
			kind: 'new',
			pluginId: NEW_PLUGIN_ID,
			hasImage: true,
			status: 'pending',
			note: null,
			fields: {
				name: 'LM Tape Echo',
				categories: ['Delay'],
				author: { name: 'Léa Martin', avatarUrl: '' },
				controlPorts: [{ name: 'Time', default: 350, min: 20, max: 2000 }]
			}
		});
		expect((await readPluginOnSite(NEW_PLUGIN_ID)).status).toBe(404);
		const publicImage = await callServer({ port: SUBMISSIONS_SERVER_PORT, path: `/images/${NEW_PLUGIN_ID}` });
		expect(publicImage.status).toBe(404);
	});

	it('keeps the published facts of the form, unknown ones included, and gives them back', async () => {
		const { status, body } = await proposeNewPlugin({ member: 'max', fields: FACTS_FORM });

		expect(status).toBe(201);
		expect(body.data.fields).toMatchObject(FACTS);
		const list = await call({ member: 'max' });
		expect(list.body.data.submissions[0].fields).toMatchObject(FACTS);
	});

	it.each(BAD_FACTS)('refuses the %s %j, and keeps no proposal', async (field, value) => {
		const answer = await proposeNewPlugin({ member: 'max', fields: { [field]: value } });

		expect(answer).toEqual({ status: 400, body: { msg: MESSAGES.invalidInput } });
		expect((await call({ member: 'max' })).body.data.submissions).toEqual([]);
	});

	it('serves the proposed picture to its author alone, kept from caches', async () => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'max' });
		const path = `${SUBMISSIONS_PATH}/${id}/image`;

		const image = await callServer({ port: SUBMISSIONS_SERVER_PORT, path, headers: { Cookie: signedIn.max.cookie } });
		const otherMember = await callServer({ port: SUBMISSIONS_SERVER_PORT, path, headers: { Cookie: signedIn.lea.cookie } });

		expect(image.status).toBe(200);
		expect(image.headers.get('Content-Type')).toBe('image/png');
		expect(image.headers.get('Cache-Control')).toBe('private, no-store');
		expect(image.headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(new Uint8Array(await image.arrayBuffer())).toEqual(new Uint8Array(await toImageFile().arrayBuffer()));
		expect(otherMember.status).toBe(404);
	});

	it('refuses a new plugin without a picture, or with a file that is not one', async () => {
		const withoutPicture = await call({ member: 'max', method: 'POST', form: toForm({ fields: NEW_PLUGIN_FORM }) });
		const page = new File(['<html></html>'], 'pedal.png', { type: 'image/png' });
		const withPage = await call({ member: 'max', method: 'POST', form: toForm({ fields: NEW_PLUGIN_FORM, image: page }) });

		expect(withoutPicture.status).toBe(400);
		expect(withPage.status).toBe(400);
	});

	it.each([
		['no name', { name: '' }],
		['no brand', { brand: ' ' }],
		['controls out of range', { controlPorts: '[{"name":"Time","default":5000,"min":20,"max":2000}]' }],
		['an author picture that is not https', { author: '{"name":"Léa","avatarUrl":"http://example.org/a.png"}' }]
	])('refuses a plugin with %s', async (_, fields) => {
		expect(await proposeNewPlugin({ member: 'max', fields })).toEqual({ status: 400, body: { msg: MESSAGES.invalidInput } });
	});

	it('refuses the name of a plugin of the site', async () => {
		expect(await proposeNewPlugin({ member: 'max', fields: { name: 'abGate' } }))
			.toEqual({ status: 409, body: { msg: MESSAGES.pluginExists } });
	});

	it('refuses a plugin that another proposal in review already names', async () => {
		await proposeNewPlugin({ member: 'lea' });

		expect(await proposeNewPlugin({ member: 'max', fields: { name: 'LM tape-echo' } }))
			.toEqual({ status: 409, body: { msg: MESSAGES.submissionOpen } });
	});

	it(`keeps ${MAX_KEPT_SUBMISSIONS} proposals of a member, and refuses one more`, async () => {
		for (let index = 0; index < MAX_KEPT_SUBMISSIONS; index += 1) {
			expect((await proposeNewPlugin({ member: 'max', fields: { name: `Max Fuzz ${index}` } })).status).toBe(201);
		}

		expect(await proposeNewPlugin({ member: 'max', fields: { name: 'Max Fuzz more' } }))
			.toEqual({ status: 409, body: { msg: MESSAGES.limitReached } });
	});
});

describe('POST /me/submissions, changes to a plugin', () => {
	it('keeps the fields that change, and leaves the plugin as it is on the site', async () => {
		const form = toForm({
			fields: { pluginId: LEA_PLUGIN.id, name: 'LM Bitcrusher', brand: 'LM Audio', description: 'Crushes the bits, and the rate.' }
		});

		const { status, body } = await call({ member: 'lea', method: 'POST', form });

		expect(status).toBe(201);
		expect(body.data).toMatchObject({
			kind: 'update', pluginId: LEA_PLUGIN.id, hasImage: false, fields: { description: 'Crushes the bits, and the rate.' }
		});
		expect((await readPluginOnSite(LEA_PLUGIN.id)).body.data.description).toBe('Crushes the bits.');
	});

	it('keeps the published facts that change alone, a removed one as unknown', async () => {
		const form = toForm({
			fields: {
				pluginId: LEA_PLUGIN.id,
				officialUrl: LEA_PLUGIN.officialUrl,
				systems: '{"macos":["au","vst3"],"linux":["lv2"]}',
				price: 'paid',
				licence: '',
				package: ''
			}
		});

		const { status, body } = await call({ member: 'lea', method: 'POST', form });

		expect(status).toBe(201);
		expect(body.data.fields).toEqual({ price: 'paid', licence: null });
		expect((await readPluginOnSite(LEA_PLUGIN.id)).body.data).toMatchObject({ price: 'free', licence: 'MIT' });
	});

	it.each(BAD_FACTS)('refuses changes with the %s %j', async (field, value) => {
		const form = toForm({ fields: { pluginId: LEA_PLUGIN.id, description: 'Crushes more.', [field]: value } });

		expect(await call({ member: 'lea', method: 'POST', form })).toEqual({ status: 400, body: { msg: MESSAGES.invalidInput } });
	});

	it('takes a new picture alone', async () => {
		const form = toForm({ fields: { pluginId: LEA_PLUGIN.id }, image: toImageFile({ type: 'image/webp' }) });

		const { status, body } = await call({ member: 'lea', method: 'POST', form });

		expect(status).toBe(201);
		expect(body.data).toMatchObject({ kind: 'update', fields: {}, hasImage: true });
	});

	it('takes a description of the longest length with line breaks and an emoji, counted as in the form', async () => {
		const lines = 'a\n'.repeat(MAX_PROPOSED_TEXT_LENGTHS.description / 2 - 1);
		const longest = `${lines}🎸a`;
		// A browser sends each line break as CRLF
		const propose = text => call({
			member: 'lea',
			method: 'POST',
			form: toForm({ fields: { pluginId: LEA_PLUGIN.id, description: text.replaceAll('\n', '\r\n') } })
		});

		expect(await propose(`${longest}a`)).toEqual({ status: 400, body: { msg: MESSAGES.invalidInput } });
		const { status, body } = await propose(longest);

		expect(status).toBe(201);
		expect(body.data.fields.description).toBe(longest);
	});

	it('refuses changes that change nothing', async () => {
		const form = toForm({ fields: { pluginId: LEA_PLUGIN.id, description: 'Crushes the bits.' } });

		expect(await call({ member: 'lea', method: 'POST', form })).toEqual({ status: 400, body: { msg: MESSAGES.invalidInput } });
	});

	it.each([
		['another member', 'max', LEA_PLUGIN.id],
		['the owner', 'lea', OWNER_PLUGIN_ID]
	])('refuses changes to a plugin of %s', async (_, member, pluginId) => {
		const form = toForm({ fields: { pluginId, description: 'Mine now.' } });

		expect(await call({ member, method: 'POST', form })).toEqual({ status: 403, body: { msg: MESSAGES.pluginOfAnotherMember } });
	});

	it('answers 404 for an unknown plugin, and 400 for an id that cannot be one', async () => {
		const unknown = toForm({ fields: { pluginId: 'no-such-plugin', description: 'x' } });
		const tooLong = toForm({ fields: { pluginId: 'a'.repeat(101), description: 'x' } });

		expect(await call({ member: 'lea', method: 'POST', form: unknown })).toEqual({ status: 404, body: { msg: MESSAGES.pluginNotFound } });
		expect((await call({ member: 'lea', method: 'POST', form: tooLong })).status).toBe(400);
	});

	it('refuses a second proposal of the same plugin while one is in review', async () => {
		const form = () => toForm({ fields: { pluginId: LEA_PLUGIN.id, description: 'Crushes more.' } });
		await call({ member: 'lea', method: 'POST', form: form() });

		expect(await call({ member: 'lea', method: 'POST', form: form() })).toEqual({ status: 409, body: { msg: MESSAGES.submissionOpen } });
	});
});

describe('PUT /me/submissions/:submissionId', () => {
	it('sends a proposal again once corrected, with its picture and the note of the owner', async () => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'lea' });
		await decide({ id, status: SUBMISSION_STATUSES.changesRequested, note: 'Explain the controls.' });
		const form = toForm({ fields: { ...NEW_PLUGIN_FORM, description: 'Time sets the delay.' } });

		const { status, body } = await call({ member: 'lea', method: 'PUT', path: `${SUBMISSIONS_PATH}/${id}`, form });

		expect(status).toBe(200);
		expect(body.data).toMatchObject({
			id, status: 'pending', hasImage: true, note: 'Explain the controls.', fields: { description: 'Time sets the delay.' }
		});
	});

	it('sends other facts for a proposal in review, and refuses a bad one', async () => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'lea', fields: FACTS_FORM });
		const path = `${SUBMISSIONS_PATH}/${id}`;
		const resend = fields => call({
			member: 'lea', method: 'PUT', path, form: toForm({ fields: { ...NEW_PLUGIN_FORM, ...FACTS_FORM, ...fields } })
		});

		const refused = await resend({ officialUrl: 'ftp://lm-audio.example/tape-echo' });
		const accepted = await resend({ officialUrl: '', licence: 'MIT' });

		expect(refused).toEqual({ status: 400, body: { msg: MESSAGES.invalidInput } });
		expect(accepted.status).toBe(200);
		expect(accepted.body.data.fields).toMatchObject({ ...FACTS, officialUrl: null, licence: 'MIT' });
	});

	it('keeps the picture as the only change once the other fields are back to those of the site', async () => {
		const siteFields = { pluginId: LEA_PLUGIN.id, description: 'Crushes the bits.' };
		const proposed = toForm({ fields: { ...siteFields, description: 'Crushes more.' }, image: toImageFile({ type: 'image/webp' }) });
		const { body: { data: { id } } } = await call({ member: 'lea', method: 'POST', form: proposed });

		const { status, body } = await call({ member: 'lea', method: 'PUT', path: `${SUBMISSIONS_PATH}/${id}`, form: toForm({ fields: siteFields }) });

		expect(status).toBe(200);
		expect(body.data).toMatchObject({ id, kind: 'update', fields: {}, hasImage: true });
	});

	it('refuses to send changes again, without a picture, that change nothing any more', async () => {
		const siteFields = { pluginId: LEA_PLUGIN.id, description: 'Crushes the bits.' };
		const proposed = toForm({ fields: { ...siteFields, description: 'Crushes more.' } });
		const { body: { data: { id } } } = await call({ member: 'lea', method: 'POST', form: proposed });

		expect(await call({ member: 'lea', method: 'PUT', path: `${SUBMISSIONS_PATH}/${id}`, form: toForm({ fields: siteFields }) }))
			.toEqual({ status: 400, body: { msg: MESSAGES.invalidInput } });
	});

	it('follows a new name of a new plugin, unless the site holds it', async () => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'lea' });
		const path = `${SUBMISSIONS_PATH}/${id}`;

		const renamed = await call({ member: 'lea', method: 'PUT', path, form: toForm({ fields: { ...NEW_PLUGIN_FORM, name: 'LM Space Echo' } }) });
		const taken = await call({ member: 'lea', method: 'PUT', path, form: toForm({ fields: { ...NEW_PLUGIN_FORM, name: 'abGate' } }) });

		expect(renamed.body.data.pluginId).toBe('lm-space-echo');
		expect(taken).toEqual({ status: 409, body: { msg: MESSAGES.pluginExists } });
	});

	it.each([SUBMISSION_STATUSES.approved, SUBMISSION_STATUSES.rejected])('refuses to change a proposal %s', async status => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'lea' });
		await decide({ id, status, note: 'Answered.' });

		const response = await call({ member: 'lea', method: 'PUT', path: `${SUBMISSIONS_PATH}/${id}`, form: toForm({ fields: NEW_PLUGIN_FORM }) });

		expect(response).toEqual({ status: 409, body: { msg: MESSAGES.submissionClosed } });
	});

	it('answers 404 for an unknown proposal and for the proposal of another member', async () => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'lea' });
		const form = toForm({ fields: NEW_PLUGIN_FORM });

		expect((await call({ member: 'max', method: 'PUT', path: `${SUBMISSIONS_PATH}/${id}`, form })).status).toBe(404);
		expect((await call({ member: 'lea', method: 'PUT', path: `${SUBMISSIONS_PATH}/unknown`, form })).status).toBe(404);
	});
});

describe('DELETE /me/submissions/:submissionId', () => {
	it('withdraws a proposal in review, with its picture', async () => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'lea' });

		const response = await call({ member: 'lea', method: 'DELETE', path: `${SUBMISSIONS_PATH}/${id}` });

		expect(response).toEqual({ status: 200, body: { msg: MESSAGES.submissionDeleted } });
		expect(await images.head(toSubmissionImageKey(id))).toBeNull();
		expect((await call({ member: 'lea' })).body.data.submissions).toEqual([]);
	});

	it('clears a rejected proposal', async () => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'lea' });
		await decide({ id, status: SUBMISSION_STATUSES.rejected, note: 'Already in the library.' });

		expect((await call({ member: 'lea', method: 'DELETE', path: `${SUBMISSIONS_PATH}/${id}` })).status).toBe(200);
	});

	it('keeps an approved proposal', async () => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'lea' });
		await decide({ id, status: SUBMISSION_STATUSES.approved });

		const response = await call({ member: 'lea', method: 'DELETE', path: `${SUBMISSIONS_PATH}/${id}` });

		expect(response).toEqual({ status: 409, body: { msg: MESSAGES.submissionClosed } });
	});

	it('answers 404 for the proposal of another member, and keeps it', async () => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'lea' });

		expect((await call({ member: 'max', method: 'DELETE', path: `${SUBMISSIONS_PATH}/${id}` })).status).toBe(404);
		expect((await call({ member: 'lea' })).body.data.submissions).toHaveLength(1);
	});
});

describe('DELETE /me, with proposals', () => {
	it('deletes the proposals of the member and their pictures', async () => {
		const { body: { data: { id } } } = await proposeNewPlugin({ member: 'zoe' });

		const response = await sendJson({
			port: SUBMISSIONS_SERVER_PORT,
			path: '/me',
			method: 'DELETE',
			json: { confirmation: 'DELETE' },
			headers: { Cookie: signedIn.zoe.cookie, Origin: SITE_ORIGIN }
		});

		expect(response.status).toBe(200);
		expect(await images.head(toSubmissionImageKey(id))).toBeNull();
		expect(await db.prepare('SELECT COUNT(*) AS count FROM submissions WHERE id = ?').bind(id).first('count')).toBe(0);
	});
});
