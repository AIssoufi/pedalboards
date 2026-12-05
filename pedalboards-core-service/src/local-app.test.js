import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it } from 'vitest';

import { callServer } from '../test/call-server.js';
import { MESSAGES } from './constants.js';
import { createLocalApp, LOCAL_IDENTITY } from './local-app.js';
import { deletePluginImage } from './storage/images.js';

const { DB: db, IMAGES: images } = env;

// Port of the test server, apart from those of the other test files
const LOCAL_SERVER_PORT = 9006;

// Origin of the local API, which serves the pictures that it stores
const LOCAL_ORIGIN = 'http://localhost:8080';

const ID = 'local-gate';
const PNG_BYTES = new Uint8Array([137, 80, 78, 71]);

createLocalApp({ db, images, publicOrigin: LOCAL_ORIGIN }).listen(LOCAL_SERVER_PORT);

afterEach(async () => {
	await db.prepare('DELETE FROM plugins WHERE id = ?').bind(ID).run();
	await deletePluginImage({ images, id: ID });
});

describe('createLocalApp', () => {
	it('gives the admin routes the fixed identity of the local API, without a token', async () => {
		const response = await callServer({ port: LOCAL_SERVER_PORT, path: '/admin/me' });

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ msg: MESSAGES.ownerFound, data: LOCAL_IDENTITY });
	});

	it('reads a created plugin and serves its image at its local address', async () => {
		const form = new FormData();
		form.set('name', 'Local Gate');
		form.set('image', new File([PNG_BYTES], 'gate.png', { type: 'image/png' }));

		const created = await callServer({ port: LOCAL_SERVER_PORT, method: 'POST', path: '/admin/plugins', form });
		const read = await callServer({ port: LOCAL_SERVER_PORT, path: `/plugin/${ID}` });
		const { data } = await read.json();
		const imageUrl = new URL(data.screenshotUrl);
		const image = await callServer({ port: LOCAL_SERVER_PORT, path: imageUrl.pathname.replace(/^\/api/, '') });

		expect(created.status).toBe(201);
		expect(read.status).toBe(200);
		expect(data).toMatchObject({ _id: ID, name: 'Local Gate' });
		expect(imageUrl.origin).toBe(LOCAL_ORIGIN);
		expect(image.status).toBe(200);
		expect(new Uint8Array(await image.arrayBuffer())).toEqual(PNG_BYTES);
	});

	it('answers 404 in JSON to an unknown route', async () => {
		const response = await callServer({ port: LOCAL_SERVER_PORT, path: '/unknown' });

		expect(response.status).toBe(404);
		expect(await response.json()).toEqual({ msg: MESSAGES.routeNotFound });
	});
});
