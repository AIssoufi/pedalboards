// Tests of the admin routes in src/routes/admin.js, as the deployed Worker mounts them: behind the
// origin, the session and the owner role (src/worker-app.js), through a test server and visitors
// signed in with a sign-in link.
import { env } from 'cloudflare:workers';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
	ADMIN_ORIGIN, signInByLink, toTestAuthSettings, toTestEmail
} from '../../test/accounts.js';
import { callServer } from '../../test/call-server.js';
import { toImageCopyFile } from '../../test/images.js';
import { MAX_PLUGIN_IMAGE_BYTES, MESSAGES, ROLES } from '../constants.js';
import { insertPlugin } from '../db/plugin-writes.js';
import { countPlugins, findPluginById } from '../db/plugins.js';
import {
	findPluginImage, findPluginImageCopy, savePluginImage, toDeletedImageKey, toImageCopyKey, toImageKey
} from '../storage/images.js';
import { createWorkerApp } from '../worker-app.js';

const { DB: db, IMAGES: images } = env;

// Port of the test server, apart from those of the other test files
const ADMIN_SERVER_PORT = 9003;

// The sign-in links that the test sender received, by address
const sentLinks = new Map();

createWorkerApp({ db, images, authSettings: toTestAuthSettings(sentLinks) }).listen(ADMIN_SERVER_PORT);

// Addresses of the owner and of a member, apart from those of the other test files
const OWNER_EMAIL = toTestEmail('admin-owner');
const MEMBER_EMAIL = toTestEmail('admin-member');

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
	const cookie = await signInByLink({ port: ADMIN_SERVER_PORT, sentLinks, email, ip });
	await db.prepare('UPDATE users SET role = ? WHERE email = ?').bind(role, email).run();
	return { Cookie: cookie, Origin: ADMIN_ORIGIN };
};

// Headers of the owner and of a member, signed in once for the whole file
const SIGNED_IN = await signInAs({ email: OWNER_EMAIL, role: ROLES.owner, ip: '192.0.2.31' });
const MEMBER = await signInAs({ email: MEMBER_EMAIL, role: ROLES.member, ip: '192.0.2.32' });

afterAll(async () => {
	await db.prepare('DELETE FROM users WHERE email IN (?, ?)').bind(OWNER_EMAIL, MEMBER_EMAIL).run();
});

// Visitors that the admin routes refuse, with the status and the message that each one gets
const REFUSED_CASES = [
	['a visitor signed out', { Origin: ADMIN_ORIGIN }, 401, MESSAGES.signInToContinue],
	['a member who is not the owner', MEMBER, 403, MESSAGES.roleRequired]
];

// Plugin that each test starts with, with the size of a seed screenshot. The tests share the local
// D1 and R2, so each one cleans up
const FIXTURE = {
	id: 'fixture-fuzz',
	name: 'Fixture Fuzz',
	label: 'Fuzz',
	brand: 'Fixture',
	categories: ['Distortion'],
	author: { name: 'Fixture' },
	controlPorts: [{ name: 'Gain', min: 0, max: 1, default: 0.5 }],
	imageWidth: 985,
	imageHeight: 161
};

// Size of an uploaded image, as the admin sends it with the image, and as the API stores it
const IMAGE_SIZE_FIELDS = { imageWidth: '261', imageHeight: '430' };
const IMAGE_SIZE = { imageWidth: 261, imageHeight: 430 };
const NO_IMAGE_SIZE = { imageWidth: null, imageHeight: null };

// The id that the create form below gives
const NEW_ID = 'new-gate';

// The fields of the create form of the admin, which sends every value as text
const FORM_FIELDS = {
	name: 'New Gate',
	label: 'Gate',
	uri: 'http://example.com/plugins/gate',
	version: '1.0',
	brand: 'Example',
	categories: 'Dynamics, Gate',
	description: 'A noise gate',
	controlPorts: '[{"name":"Threshold","default":0.25,"max":1,"min":0}]',
	author: '{"avatarUrl":"","name":""}'
};

// The published facts of a plugin, as the admin sends them, and as the API gives them back
const FACT_FIELDS = {
	officialUrl: 'https://example.com/gate',
	systems: '{"linux":["vst3","lv2"],"macos":[]}',
	price: 'paid',
	licence: 'GPL-3.0-or-later',
	package: 'Example Suite'
};
const FACTS = {
	officialUrl: 'https://example.com/gate',
	systems: { linux: ['lv2', 'vst3'], macos: [] },
	price: 'paid',
	licence: 'GPL-3.0-or-later',
	package: 'Example Suite'
};
const NO_FACT_FIELDS = { officialUrl: '', systems: '{}', price: '', licence: '', package: '' };
const NO_FACTS = { officialUrl: null, systems: null, price: null, licence: null, package: null };

// Facts that the API refuses, each with what the form gives
const REFUSED_FACTS = [
	['an official page that runs a script', { officialUrl: 'javascript:alert(1)' }],
	['an official page without its scheme', { officialUrl: 'example.com/gate' }],
	['a system out of the list', { systems: '{"amiga":["lv2"]}' }],
	['a format out of the list', { systems: '{"linux":["exe"]}' }],
	['AU out of macOS', { systems: '{"windows":["au"]}' }],
	['systems that are not JSON', { systems: 'linux' }],
	['a price out of the list', { price: '12 EUR' }]
];

const PNG_BYTES = new Uint8Array([137, 80, 78, 71]);
const PNG = new File([PNG_BYTES], 'gate.png', { type: 'image/png' });

const toImageUrlPattern = id => new RegExp(`^https://pedalboards\\.issoufi\\.fr/api/images/${id}\\?v=\\d+$`);

// Copies of an uploaded image, as the admin sends them: one per slot, the second as wide as the image
const SMALL_COPY = toImageCopyFile({ width: 200 });
const LARGE_COPY = toImageCopyFile({ width: 261, size: 80 });

// Keys of every copy that the tests may write, under the image of a plugin or set aside
const COPY_KEYS = [FIXTURE.id, NEW_ID]
	.flatMap(id => [toImageKey(id), toDeletedImageKey(id)])
	.flatMap(imageKey => [200, 400].map(slot => toImageCopyKey({ imageKey, slot })));

/**
 * Builds a form from text fields and files.
 *
 * @param {Record<string, string | File>} entries - Value of each field.
 * @returns {FormData} The form.
 */
const toForm = entries => {
	const form = new FormData();
	Object.entries(entries).forEach(([name, value]) => form.append(name, value));
	return form;
};

/**
 * Calls the test server, signed in unless the headers say otherwise, and reads its JSON answer.
 *
 * @param {Object} params
 * @param {string} params.method - HTTP method.
 * @param {string} params.path - Path and query under /api.
 * @param {FormData} [params.form] - Form to send.
 * @param {Record<string, string>} [params.headers] - Headers, those of the owner by default.
 * @returns {Promise<{ status: number, headers: Headers, body: any }>} The status, the headers and the parsed JSON body.
 */
const callApi = async ({ headers = SIGNED_IN, ...params }) => {
	const response = await callServer({ port: ADMIN_SERVER_PORT, headers, ...params });
	return { status: response.status, headers: response.headers, body: await response.json() };
};

beforeEach(async () => {
	await insertPlugin({ db, plugin: FIXTURE });
});

afterEach(async () => {
	await db.prepare('DELETE FROM plugins WHERE id IN (?, ?)').bind(FIXTURE.id, NEW_ID).run();
	await images.delete([
		toImageKey(FIXTURE.id), toImageKey(NEW_ID), toDeletedImageKey(FIXTURE.id), toDeletedImageKey(NEW_ID), ...COPY_KEYS
	]);
});

describe('the checks', () => {
	// Each admin route, with what it would change
	const ROUTES = [
		['GET /admin/me', { method: 'GET', path: '/admin/me' }],
		['POST /admin/plugins', { method: 'POST', path: '/admin/plugins', form: toForm({ ...FORM_FIELDS, image: PNG }) }],
		['PUT /admin/plugins/:id', { method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm({ label: 'Changed' }) }],
		['PUT /admin/plugins/:id with facts', { method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm(FACT_FIELDS) }],
		['DELETE /admin/plugins/:id', { method: 'DELETE', path: `/admin/plugins/${FIXTURE.id}` }],
		['an unknown admin route', { method: 'GET', path: '/admin/unknown' }]
	];
	const CASES = ROUTES.flatMap(([route, request]) => REFUSED_CASES.map(([visitor, headers, status, message]) => [
		route, visitor, request, headers, status, message
	]));

	it.each(CASES)('refuses %s to %s, and changes nothing', async (route, visitor, request, headers, status, message) => {
		const fixturePlugin = await findPluginById({ db, id: FIXTURE.id });

		const { status: answeredStatus, body } = await callApi({ ...request, headers });

		expect(answeredStatus).toBe(status);
		expect(body).toEqual({ msg: message });
		expect(await findPluginById({ db, id: FIXTURE.id })).toEqual(fixturePlugin);
		expect(await findPluginById({ db, id: NEW_ID })).toBeNull();
		expect(await findPluginImage({ images, id: NEW_ID })).toBeNull();
	});

	it.each(ROUTES.filter(([, { method }]) => method !== 'GET'))(
		'refuses %s to the owner on a page of another site',
		async (route, request) => {
			const { status, body } = await callApi({ ...request, headers: { ...SIGNED_IN, Origin: 'https://other.example' } });

			expect(status).toBe(403);
			expect(body).toEqual({ msg: MESSAGES.otherSiteRefused });
			expect(await findPluginById({ db, id: FIXTURE.id })).not.toBeNull();
			expect(await findPluginById({ db, id: NEW_ID })).toBeNull();
		}
	);

	it('checks the path whatever its case', async () => {
		const { status } = await callApi({ method: 'DELETE', path: `/ADMIN/plugins/${FIXTURE.id}`, headers: MEMBER });

		expect(status).toBe(403);
		expect(await findPluginById({ db, id: FIXTURE.id })).not.toBeNull();
	});

	it('takes the session of the site too, which the admin shares', async () => {
		const { status } = await callApi({ method: 'GET', path: '/admin/me', headers: { Cookie: SIGNED_IN.Cookie } });

		expect(status).toBe(200);
	});

	it('answers an unknown admin route of the owner with 404', async () => {
		const { status, body } = await callApi({ method: 'GET', path: '/admin/unknown' });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.routeNotFound });
	});
});

describe('GET /api/admin/me', () => {
	it('gives the signed-in owner', async () => {
		const { status, body } = await callApi({ method: 'GET', path: '/admin/me' });

		expect(status).toBe(200);
		expect(body).toEqual({
			msg: MESSAGES.ownerFound,
			data: { id: expect.any(String), email: OWNER_EMAIL, name: '', image: null, role: ROLES.owner }
		});
	});
});

describe('POST /api/admin/plugins', () => {
	it('creates a plugin with its image, at an address of the public site', async () => {
		const { status, body } = await callApi({ method: 'POST', path: '/admin/plugins', form: toForm({ ...FORM_FIELDS, image: PNG }) });

		expect(status).toBe(201);
		expect(body.msg).toBe(MESSAGES.pluginCreated);
		expect(body.data).toMatchObject({
			_id: NEW_ID,
			name: 'New Gate',
			label: 'Gate',
			categories: ['Dynamics', 'Gate'],
			controlPorts: [{ name: 'Threshold', default: 0.25, max: 1, min: 0 }],
			author: { avatarUrl: '', name: '' },
			pedalboardCount: 0
		});
		expect(body.data.screenshotUrl).toMatch(toImageUrlPattern(NEW_ID));
		expect(await findPluginById({ db, id: NEW_ID })).toEqual(body.data);
		const image = await findPluginImage({ images, id: NEW_ID });
		expect(image.httpMetadata.contentType).toBe('image/png');
		expect(new Uint8Array(await image.arrayBuffer())).toEqual(PNG_BYTES);
	});

	it('creates a plugin with the copies of its image, under the version of the image', async () => {
		const { status, body } = await callApi({
			method: 'POST',
			path: '/admin/plugins',
			form: toForm({ ...FORM_FIELDS, image: PNG, imageCopy200: SMALL_COPY, imageCopy400: LARGE_COPY })
		});

		expect(status).toBe(201);
		const version = new URL(body.data.screenshotUrl).searchParams.get('v');
		expect(body.data.screenshotCopies).toEqual([
			{ url: `https://pedalboards.issoufi.fr/api/images/${NEW_ID}/copies/200?v=${version}`, width: 200 },
			{ url: `https://pedalboards.issoufi.fr/api/images/${NEW_ID}/copies/400?v=${version}`, width: 261 }
		]);
		const largeCopy = await findPluginImageCopy({ images, id: NEW_ID, slot: 400 });
		expect(largeCopy.httpMetadata.contentType).toBe('image/webp');
		expect(largeCopy.size).toBe(LARGE_COPY.size);
		expect(await findPluginImageCopy({ images, id: NEW_ID, slot: 200 })).not.toBeNull();
	});

	it('gives the copies of an uploaded image to the read routes', async () => {
		await callApi({ method: 'POST', path: '/admin/plugins', form: toForm({ ...FORM_FIELDS, image: PNG, imageCopy200: SMALL_COPY }) });

		const response = await callServer({ port: ADMIN_SERVER_PORT, path: `/plugin/${NEW_ID}` });

		const { data } = await response.json();
		expect(data.screenshotCopies).toEqual([{ url: expect.stringMatching(/\/api\/images\/new-gate\/copies\/200\?v=\d+$/), width: 200 }]);
	});

	it('creates a plugin without copies when the browser made none', async () => {
		const { status, body } = await callApi({ method: 'POST', path: '/admin/plugins', form: toForm({ ...FORM_FIELDS, image: PNG }) });

		expect(status).toBe(201);
		expect(body.data.screenshotCopies).toEqual([]);
		expect(await findPluginImageCopy({ images, id: NEW_ID, slot: 200 })).toBeNull();
	});

	it('creates a plugin with the size of its image', async () => {
		const { status, body } = await callApi({
			method: 'POST',
			path: '/admin/plugins',
			form: toForm({ ...FORM_FIELDS, image: PNG, imageCopy200: SMALL_COPY, ...IMAGE_SIZE_FIELDS })
		});

		expect(status).toBe(201);
		expect(body.data).toMatchObject(IMAGE_SIZE);
		expect(await findPluginById({ db, id: NEW_ID })).toMatchObject(IMAGE_SIZE);
	});

	it('creates a plugin without a size when the browser could not read that of its image', async () => {
		const { status, body } = await callApi({ method: 'POST', path: '/admin/plugins', form: toForm({ ...FORM_FIELDS, image: PNG }) });

		expect(status).toBe(201);
		expect(body.data).toMatchObject(NO_IMAGE_SIZE);
	});

	it.each([
		['no image', {}],
		['an empty file input', { image: new File([], '', { type: 'application/octet-stream' }) }]
	])('creates a plugin without a screenshot from a form with %s', async (title, files) => {
		const { status, body } = await callApi({ method: 'POST', path: '/admin/plugins', form: toForm({ ...FORM_FIELDS, ...files }) });

		expect(status).toBe(201);
		expect(body.data.screenshotUrl).toBe('');
		expect(body.data.screenshotCopies).toEqual([]);
		expect(body.data).toMatchObject(NO_IMAGE_SIZE);
		expect(await findPluginImage({ images, id: NEW_ID })).toBeNull();
	});

	it('creates a plugin with its published facts, which the read route gives', async () => {
		const { status, body } = await callApi({ method: 'POST', path: '/admin/plugins', form: toForm({ ...FORM_FIELDS, ...FACT_FIELDS }) });

		expect(status).toBe(201);
		expect(body.data).toMatchObject(FACTS);
		const response = await callServer({ port: ADMIN_SERVER_PORT, path: `/plugin/${NEW_ID}` });
		const { data } = await response.json();
		expect(data).toMatchObject(FACTS);
	});

	it.each([
		['empty facts', NO_FACT_FIELDS],
		['no fact', {}]
	])('creates a plugin whose facts are not known from a form with %s', async (title, fields) => {
		const { status, body } = await callApi({ method: 'POST', path: '/admin/plugins', form: toForm({ ...FORM_FIELDS, ...fields }) });

		expect(status).toBe(201);
		expect(body.data).toMatchObject(NO_FACTS);
	});

	it('answers 409 to a name that gives the id of another plugin, and keeps that plugin', async () => {
		const fixturePlugin = await findPluginById({ db, id: FIXTURE.id });

		const { status, body } = await callApi({
			method: 'POST',
			path: '/admin/plugins',
			form: toForm({ ...FORM_FIELDS, name: 'FIXTURE fuzz!', image: PNG })
		});

		expect(status).toBe(409);
		expect(body).toEqual({ msg: MESSAGES.pluginExists });
		expect(await findPluginById({ db, id: FIXTURE.id })).toEqual(fixturePlugin);
		expect(await findPluginImage({ images, id: FIXTURE.id })).toBeNull();
	});

	it.each([
		['no name', { ...FORM_FIELDS, name: undefined }],
		['a name without letters nor digits', { ...FORM_FIELDS, name: '!!' }],
		['an invalid author', { ...FORM_FIELDS, author: '{' }],
		['an author that is not an object', { ...FORM_FIELDS, author: '[]' }],
		['control ports that are not a list', { ...FORM_FIELDS, controlPorts: '{}' }],
		['a negative pedalboard count', { ...FORM_FIELDS, pedalboardCount: '-1' }],
		['an SVG image', { ...FORM_FIELDS, image: new File(['<svg/>'], 'gate.svg', { type: 'image/svg+xml' }) }],
		['an image larger than 5 MiB', { ...FORM_FIELDS, image: new File([new Uint8Array(MAX_PLUGIN_IMAGE_BYTES + 1)], 'gate.png', { type: 'image/png' }) }],
		['copies without an image', { ...FORM_FIELDS, imageCopy200: SMALL_COPY }],
		['a copy that is not WebP', { ...FORM_FIELDS, image: PNG, imageCopy200: PNG }],
		['a copy wider than its slot', { ...FORM_FIELDS, image: PNG, imageCopy200: LARGE_COPY }],
		['a size without an image', { ...FORM_FIELDS, ...IMAGE_SIZE_FIELDS }],
		['a width of 0', { ...FORM_FIELDS, image: PNG, ...IMAGE_SIZE_FIELDS, imageWidth: '0' }],
		['a height with decimals', { ...FORM_FIELDS, image: PNG, ...IMAGE_SIZE_FIELDS, imageHeight: '430.5' }],
		['an empty width', { ...FORM_FIELDS, image: PNG, ...IMAGE_SIZE_FIELDS, imageWidth: '' }],
		['a width alone', { ...FORM_FIELDS, image: PNG, imageWidth: '261' }],
		...REFUSED_FACTS.map(([title, fields]) => [title, { ...FORM_FIELDS, ...fields }])
	])('answers 400 to a form with %s, and creates nothing', async (title, fields) => {
		const definedFields = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
		const countBefore = await countPlugins({ db, filters: {} });

		const { status, body } = await callApi({ method: 'POST', path: '/admin/plugins', form: toForm(definedFields) });

		expect(status).toBe(400);
		expect(body).toEqual({ msg: MESSAGES.invalidInput });
		expect(await countPlugins({ db, filters: {} })).toBe(countBefore);
	});

	it('answers 400 to a request without a form', async () => {
		const response = await callServer({
			port: ADMIN_SERVER_PORT,
			method: 'POST',
			path: '/admin/plugins',
			body: JSON.stringify({ name: 'New Gate' }),
			contentType: 'application/json',
			headers: SIGNED_IN
		});

		expect(response.status).toBe(400);
		expect(await findPluginById({ db, id: NEW_ID })).toBeNull();
	});
});

describe('PUT /api/admin/plugins/:id', () => {
	it('changes the given fields and keeps the others', async () => {
		const fixturePlugin = await findPluginById({ db, id: FIXTURE.id });

		const { status, body } = await callApi({
			method: 'PUT',
			path: `/admin/plugins/${FIXTURE.id}`,
			form: toForm({ label: 'Big Fuzz', categories: 'Distortion,Fuzz', pedalboardCount: '7' })
		});

		expect(status).toBe(200);
		expect(body).toEqual({
			msg: MESSAGES.pluginUpdated,
			data: { ...fixturePlugin, label: 'Big Fuzz', categories: ['Distortion', 'Fuzz'], pedalboardCount: 7 }
		});
		expect(await findPluginById({ db, id: FIXTURE.id })).toEqual(body.data);
	});

	it('sets the published facts, then empties them, and keeps the other fields', async () => {
		const fixturePlugin = await findPluginById({ db, id: FIXTURE.id });
		const path = `/admin/plugins/${FIXTURE.id}`;

		const { status, body } = await callApi({ method: 'PUT', path, form: toForm(FACT_FIELDS) });

		expect(status).toBe(200);
		expect(body.data).toEqual({ ...fixturePlugin, ...FACTS });
		expect(await findPluginById({ db, id: FIXTURE.id })).toEqual(body.data);

		const { status: emptiedStatus, body: emptied } = await callApi({ method: 'PUT', path, form: toForm(NO_FACT_FIELDS) });

		expect(emptiedStatus).toBe(200);
		expect(emptied.data).toEqual({ ...fixturePlugin, ...NO_FACTS });
		expect(await findPluginById({ db, id: FIXTURE.id })).toEqual(emptied.data);
	});

	it('keeps the published facts when the form leaves them out', async () => {
		const path = `/admin/plugins/${FIXTURE.id}`;
		await callApi({ method: 'PUT', path, form: toForm(FACT_FIELDS) });

		const { body } = await callApi({ method: 'PUT', path, form: toForm({ label: 'Big Fuzz' }) });

		expect(body.data).toMatchObject({ ...FACTS, label: 'Big Fuzz' });
	});

	it('replaces the image and its address', async () => {
		await savePluginImage({ images, id: FIXTURE.id, image: new File(['old'], 'old.gif', { type: 'image/gif' }) });

		const { status, body } = await callApi({ method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm({ image: PNG }) });

		expect(status).toBe(200);
		expect(body.data.screenshotUrl).toMatch(toImageUrlPattern(FIXTURE.id));
		expect(body.data.label).toBe(FIXTURE.label);
		const image = await findPluginImage({ images, id: FIXTURE.id });
		expect(image.httpMetadata.contentType).toBe('image/png');
	});

	it('replaces the copies of the former image, and deletes those that the new one has not', async () => {
		const uploadForm = toForm({ image: PNG, imageCopy200: SMALL_COPY, imageCopy400: LARGE_COPY });
		await callApi({ method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: uploadForm });
		const narrowCopy = toImageCopyFile({ width: 150, size: 48 });

		const { status, body } = await callApi({
			method: 'PUT',
			path: `/admin/plugins/${FIXTURE.id}`,
			form: toForm({ image: PNG, imageCopy200: narrowCopy })
		});

		expect(status).toBe(200);
		expect(body.data.screenshotCopies).toEqual([{ url: expect.stringContaining(`/api/images/${FIXTURE.id}/copies/200?v=`), width: 150 }]);
		expect((await findPluginImageCopy({ images, id: FIXTURE.id, slot: 200 })).size).toBe(48);
		expect(await findPluginImageCopy({ images, id: FIXTURE.id, slot: 400 })).toBeNull();
	});

	it('replaces the size of the former image with the one of the new image', async () => {
		const { status, body } = await callApi({
			method: 'PUT',
			path: `/admin/plugins/${FIXTURE.id}`,
			form: toForm({ image: PNG, ...IMAGE_SIZE_FIELDS })
		});

		expect(status).toBe(200);
		expect(body.data).toMatchObject({ ...IMAGE_SIZE, label: FIXTURE.label });
		expect(await findPluginById({ db, id: FIXTURE.id })).toMatchObject(IMAGE_SIZE);
	});

	it('empties the size of the former image when the new one comes without', async () => {
		const { body } = await callApi({ method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm({ image: PNG }) });

		expect(body.data).toMatchObject(NO_IMAGE_SIZE);
	});

	it('drops the copies of the former image when the new one comes without', async () => {
		await callApi({ method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm({ image: PNG, imageCopy200: SMALL_COPY }) });

		const { body } = await callApi({ method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm({ image: PNG }) });

		expect(body.data.screenshotCopies).toEqual([]);
		expect(await findPluginImageCopy({ images, id: FIXTURE.id, slot: 200 })).toBeNull();
	});

	it('keeps the image, its copies and its size when the form changes only the text', async () => {
		const { body: uploaded } = await callApi({
			method: 'PUT',
			path: `/admin/plugins/${FIXTURE.id}`,
			form: toForm({ image: PNG, imageCopy200: SMALL_COPY, ...IMAGE_SIZE_FIELDS })
		});

		const { body } = await callApi({ method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm({ label: 'Big Fuzz' }) });

		expect(body.data).toMatchObject({
			screenshotUrl: uploaded.data.screenshotUrl, screenshotCopies: uploaded.data.screenshotCopies, ...IMAGE_SIZE
		});
		expect(await findPluginImageCopy({ images, id: FIXTURE.id, slot: 200 })).not.toBeNull();
	});

	it('keeps the image when the form has an empty file input', async () => {
		const { body } = await callApi({
			method: 'PUT',
			path: `/admin/plugins/${FIXTURE.id}`,
			form: toForm({ label: 'Big Fuzz', image: new File([], '', { type: 'application/octet-stream' }) })
		});

		expect(body.data.screenshotUrl).toBe('');
		expect(body.data.label).toBe('Big Fuzz');
		expect(body.data).toMatchObject({ imageWidth: FIXTURE.imageWidth, imageHeight: FIXTURE.imageHeight });
	});

	it('answers 404 to an unknown plugin and stores no image', async () => {
		const { status, body } = await callApi({ method: 'PUT', path: `/admin/plugins/${NEW_ID}`, form: toForm({ label: 'Gate', image: PNG }) });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.pluginNotFound });
		expect(await findPluginImage({ images, id: NEW_ID })).toBeNull();
	});

	it.each([
		['no field', {}],
		['only fields that are not saved', { _id: 'other', stable: 'true' }],
		['an empty name', { name: ' ' }],
		['invalid control ports', { controlPorts: '[1]' }],
		['a pedalboard count with decimals', { pedalboardCount: '1.5' }],
		['an image that is not one', { image: new File(['<html>'], 'page.html', { type: 'text/html' }) }],
		['copies without an image', { label: 'Big Fuzz', imageCopy200: SMALL_COPY }],
		['a copy that is not a WebP image', { image: PNG, imageCopy400: new File([PNG_BYTES], 'copy.webp', { type: 'image/webp' }) }],
		['a size without an image', { label: 'Big Fuzz', ...IMAGE_SIZE_FIELDS }],
		['a negative height', { image: PNG, ...IMAGE_SIZE_FIELDS, imageHeight: '-430' }],
		['a height alone', { image: PNG, imageHeight: '430' }],
		...REFUSED_FACTS.map(([title, fields]) => [title, { label: 'Big Fuzz', ...fields }])
	])('answers 400 to a form with %s, and changes nothing', async (title, fields) => {
		const fixturePlugin = await findPluginById({ db, id: FIXTURE.id });

		const { status, body } = await callApi({ method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm(fields) });

		expect(status).toBe(400);
		expect(body).toEqual({ msg: MESSAGES.invalidInput });
		expect(await findPluginById({ db, id: FIXTURE.id })).toEqual(fixturePlugin);
	});
});

describe('DELETE /api/admin/plugins/:id', () => {
	it('deletes a plugin, and sets its image aside for the restore window', async () => {
		await savePluginImage({ images, id: FIXTURE.id, image: PNG });

		const { status, body } = await callApi({ method: 'DELETE', path: `/admin/plugins/${FIXTURE.id}` });

		expect(status).toBe(200);
		expect(body).toEqual({ msg: MESSAGES.pluginDeleted });
		expect(await findPluginById({ db, id: FIXTURE.id })).toBeNull();
		expect(await findPluginImage({ images, id: FIXTURE.id })).toBeNull();
		const setAside = await images.get(toDeletedImageKey(FIXTURE.id));
		expect(new Uint8Array(await setAside.arrayBuffer())).toEqual(PNG_BYTES);
	});

	it('sets the copies of its image aside too', async () => {
		await callApi({ method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm({ image: PNG, imageCopy200: SMALL_COPY }) });

		await callApi({ method: 'DELETE', path: `/admin/plugins/${FIXTURE.id}` });

		expect(await findPluginImageCopy({ images, id: FIXTURE.id, slot: 200 })).toBeNull();
		const setAside = await images.head(toImageCopyKey({ imageKey: toDeletedImageKey(FIXTURE.id), slot: 200 }));
		expect(setAside.size).toBe(SMALL_COPY.size);
	});

	it('deletes a plugin without an image', async () => {
		const { status } = await callApi({ method: 'DELETE', path: `/admin/plugins/${FIXTURE.id}` });

		expect(status).toBe(200);
		expect(await images.head(toDeletedImageKey(FIXTURE.id))).toBeNull();
	});

	it('answers 404 to an unknown plugin', async () => {
		const countBefore = await countPlugins({ db, filters: {} });

		const { status, body } = await callApi({ method: 'DELETE', path: '/admin/plugins/unknown' });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.pluginNotFound });
		expect(await countPlugins({ db, filters: {} })).toBe(countBefore);
	});
});

describe('CORS', () => {
	it.each([
		['GET', '/admin/me'],
		['OPTIONS', `/admin/plugins/${FIXTURE.id}`]
	])('sends no CORS header to %s %s', async (method, path) => {
		const response = await callServer({ port: ADMIN_SERVER_PORT, method, path, headers: SIGNED_IN });

		expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
		expect(response.headers.get('Access-Control-Allow-Methods')).toBeNull();
	});
});
