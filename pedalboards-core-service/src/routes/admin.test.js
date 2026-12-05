import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
	signTestToken, TEST_AUDIENCE, TEST_EMAIL, TEST_TEAM_DOMAIN, testKeys, toAccessHeader, toRefusedTokenCases
} from '../../test/access-tokens.js';
import { callServer } from '../../test/call-server.js';
import { createAccessCheck } from '../access.js';
import { createApp } from '../app.js';
import { MAX_PLUGIN_IMAGE_BYTES, MESSAGES } from '../constants.js';
import { insertPlugin } from '../db/plugin-writes.js';
import { countPlugins, findPluginById } from '../db/plugins.js';
import { findPluginImage, savePluginImage, toDeletedImageKey, toImageKey } from '../storage/images.js';
import { createAdminRouter } from './admin.js';

const { DB: db, IMAGES: images } = env;

// Port of the test server, apart from those of the other test files
const ADMIN_SERVER_PORT = 9003;

// Origin of the picture addresses: the public site, whatever host the request called
const PUBLIC_ORIGIN = 'https://pedalboards.issoufi.fr';

createApp(createAdminRouter({
	db,
	images,
	checkAccess: createAccessCheck({ teamDomain: TEST_TEAM_DOMAIN, audience: TEST_AUDIENCE, keys: testKeys }),
	publicOrigin: PUBLIC_ORIGIN
})).listen(ADMIN_SERVER_PORT);

// Header of a valid token, and those that the routes refuse, signed once for the whole file
const SIGNED_IN = toAccessHeader(await signTestToken());
const REFUSED_TOKEN_CASES = await toRefusedTokenCases();

// Plugin that each test starts with. The tests share the local D1 and R2, so each one cleans up
const FIXTURE = {
	id: 'fixture-fuzz',
	name: 'Fixture Fuzz',
	label: 'Fuzz',
	brand: 'Fixture',
	categories: ['Distortion'],
	author: { name: 'Fixture' },
	controlPorts: [{ name: 'Gain', min: 0, max: 1, default: 0.5 }]
};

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

const PNG_BYTES = new Uint8Array([137, 80, 78, 71]);
const PNG = new File([PNG_BYTES], 'gate.png', { type: 'image/png' });

const toImageUrlPattern = id => new RegExp(`^https://pedalboards\\.issoufi\\.fr/api/images/${id}\\?v=\\d+$`);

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
 * @param {Record<string, string>} [params.headers] - Headers, the token of the owner by default.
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
		toImageKey(FIXTURE.id), toImageKey(NEW_ID), toDeletedImageKey(FIXTURE.id), toDeletedImageKey(NEW_ID)
	]);
});

describe('the identity check', () => {
	// Each admin route, with what it would change
	const ROUTES = [
		['GET /admin/me', { method: 'GET', path: '/admin/me' }],
		['POST /admin/plugins', { method: 'POST', path: '/admin/plugins', form: toForm({ ...FORM_FIELDS, image: PNG }) }],
		['PUT /admin/plugins/:id', { method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm({ label: 'Changed' }) }],
		['DELETE /admin/plugins/:id', { method: 'DELETE', path: `/admin/plugins/${FIXTURE.id}` }],
		['an unknown admin route', { method: 'GET', path: '/admin/unknown' }]
	];
	const CASES = ROUTES.flatMap(([route, request]) => REFUSED_TOKEN_CASES.map(([token, headers]) => [route, token, request, headers]));

	it.each(CASES)('refuses %s with %s, and changes nothing', async (route, token, request, headers) => {
		const fixturePlugin = await findPluginById({ db, id: FIXTURE.id });

		const { status, body } = await callApi({ ...request, headers });

		expect(status).toBe(401);
		expect(body).toEqual({ msg: MESSAGES.signInRequired });
		expect(await findPluginById({ db, id: FIXTURE.id })).toEqual(fixturePlugin);
		expect(await findPluginById({ db, id: NEW_ID })).toBeNull();
		expect(await findPluginImage({ images, id: NEW_ID })).toBeNull();
	});

	it('checks the path whatever its case', async () => {
		const { status } = await callApi({ method: 'DELETE', path: `/ADMIN/plugins/${FIXTURE.id}`, headers: {} });

		expect(status).toBe(401);
		expect(await findPluginById({ db, id: FIXTURE.id })).not.toBeNull();
	});

	it('answers an unknown admin route of the owner with 404', async () => {
		const { status, body } = await callApi({ method: 'GET', path: '/admin/unknown' });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.routeNotFound });
	});
});

describe('GET /api/admin/me', () => {
	it('gives the email of the signed-in owner', async () => {
		const { status, body } = await callApi({ method: 'GET', path: '/admin/me' });

		expect(status).toBe(200);
		expect(body).toEqual({ msg: MESSAGES.ownerFound, data: { email: TEST_EMAIL } });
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

	it.each([
		['no image', {}],
		['an empty file input', { image: new File([], '', { type: 'application/octet-stream' }) }]
	])('creates a plugin without a screenshot from a form with %s', async (title, files) => {
		const { status, body } = await callApi({ method: 'POST', path: '/admin/plugins', form: toForm({ ...FORM_FIELDS, ...files }) });

		expect(status).toBe(201);
		expect(body.data.screenshotUrl).toBe('');
		expect(await findPluginImage({ images, id: NEW_ID })).toBeNull();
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
		['an image larger than 5 MiB', { ...FORM_FIELDS, image: new File([new Uint8Array(MAX_PLUGIN_IMAGE_BYTES + 1)], 'gate.png', { type: 'image/png' }) }]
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

	it('replaces the image and its address', async () => {
		await savePluginImage({ images, id: FIXTURE.id, image: new File(['old'], 'old.gif', { type: 'image/gif' }) });

		const { status, body } = await callApi({ method: 'PUT', path: `/admin/plugins/${FIXTURE.id}`, form: toForm({ image: PNG }) });

		expect(status).toBe(200);
		expect(body.data.screenshotUrl).toMatch(toImageUrlPattern(FIXTURE.id));
		expect(body.data.label).toBe(FIXTURE.label);
		const image = await findPluginImage({ images, id: FIXTURE.id });
		expect(image.httpMetadata.contentType).toBe('image/png');
	});

	it('keeps the image when the form has an empty file input', async () => {
		const { body } = await callApi({
			method: 'PUT',
			path: `/admin/plugins/${FIXTURE.id}`,
			form: toForm({ label: 'Big Fuzz', image: new File([], '', { type: 'application/octet-stream' }) })
		});

		expect(body.data.screenshotUrl).toBe('');
		expect(body.data.label).toBe('Big Fuzz');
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
		['an image that is not one', { image: new File(['<html>'], 'page.html', { type: 'text/html' }) }]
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
