import { httpServerHandler } from 'cloudflare:node';
import { Router } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { createApp } from './app.js';
import { MESSAGES } from './constants.js';
import { ConflictError } from './errors.js';
import { isPrivatePath } from './middlewares.js';
import { createReadRouter } from './routes/read.js';

// Ports of the test servers, apart from the one of the Worker entry
const BROKEN_DATABASE_PORT = 9001;
const FAILING_ROUTE_PORT = 9002;

const brokenDb = {
	prepare: () => {
		throw new Error('D1_ERROR: no such table: plugins at offset 14 (SQLITE_ERROR)');
	}
};
const failingRouter = Router()
	.get('/fail', () => {
		throw new Error('Unexpected failure');
	})
	.get('/conflict', () => {
		throw new ConflictError('Plugin id taken');
	})
	.get('/open-proposal', () => {
		throw new ConflictError('Open proposal of abgate', { reply: MESSAGES.submissionOpen });
	})
	.get(['/ping', '/admin/ping'], (req, res) => {
		res.json({});
	});

createApp(createReadRouter(brokenDb)).listen(BROKEN_DATABASE_PORT);
createApp(failingRouter).listen(FAILING_ROUTE_PORT);

/**
 * Calls one of the test servers.
 *
 * @param {Object} params
 * @param {number} params.port - Port of the server.
 * @param {string} params.path - Path under /api.
 * @returns {Promise<{ status: number, headers: Headers, text: string }>} The status, the headers and the raw body.
 */
const callServer = async ({ port, path }) => {
	const response = await httpServerHandler({ port }).fetch(new Request(`https://pedalboards.issoufi.fr/api${path}`));
	return { status: response.status, headers: response.headers, text: await response.text() };
};

describe('createApp', () => {
	it.each(['/plugins', '/plugins/count', '/plugin/abgate'])('answers %s with 503 when the database fails', async path => {
		const logError = vi.spyOn(console, 'error').mockImplementation(() => {});

		const { status, text } = await callServer({ port: BROKEN_DATABASE_PORT, path });

		expect(status).toBe(503);
		expect(JSON.parse(text)).toEqual({ msg: MESSAGES.databaseError });
		expect(text).not.toContain('SQLITE_ERROR');
		expect(logError).toHaveBeenCalledOnce();
	});

	it('answers an unexpected error with 500 and no stack', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});

		const { status, text } = await callServer({ port: FAILING_ROUTE_PORT, path: '/fail' });

		expect(status).toBe(500);
		expect(JSON.parse(text)).toEqual({ msg: MESSAGES.internalError });
		expect(text).not.toContain('Unexpected failure');
	});

	it('answers a plugin that already exists with 409, without logging it', async () => {
		const logError = vi.spyOn(console, 'error').mockImplementation(() => {});

		const { status, text } = await callServer({ port: FAILING_ROUTE_PORT, path: '/conflict' });

		expect(status).toBe(409);
		expect(JSON.parse(text)).toEqual({ msg: MESSAGES.pluginExists });
		expect(logError).not.toHaveBeenCalled();
	});

	it('answers another conflict with 409 and its own reply', async () => {
		const logError = vi.spyOn(console, 'error').mockImplementation(() => {});

		const { status, text } = await callServer({ port: FAILING_ROUTE_PORT, path: '/open-proposal' });

		expect(status).toBe(409);
		expect(JSON.parse(text)).toEqual({ msg: MESSAGES.submissionOpen });
		expect(text).not.toContain('abgate');
		expect(logError).not.toHaveBeenCalled();
	});

	it('lets the scripts of any origin read the read routes', async () => {
		const { headers } = await callServer({ port: FAILING_ROUTE_PORT, path: '/ping' });

		expect(headers.get('Access-Control-Allow-Origin')).toBe('*');
		expect(headers.get('Access-Control-Allow-Methods')).toBe('GET');
	});

	it.each(['/admin/ping', '/ADMIN/ping', '/admin'])('sends no CORS header on the admin path %s', async path => {
		const { headers } = await callServer({ port: FAILING_ROUTE_PORT, path });

		expect(headers.get('Access-Control-Allow-Origin')).toBeNull();
		expect(headers.get('Access-Control-Allow-Methods')).toBeNull();
	});
});

describe('isPrivatePath', () => {
	it.each([
		'/api/admin', '/api/admin/', '/api/admin/me', '/api/Admin/plugins/gate',
		'/api/auth', '/api/auth/sign-in/social', '/api/AUTH/session', '/api/me', '/api/me/boards'
	])('keeps %s', path => {
		expect(isPrivatePath(path)).toBe(true);
	});

	it.each([
		'/api/plugins', '/api/administrator', '/admin', '/api/plugin/admin', '/api/authors', '/api/meta',
		'/auth/sign-in', '/me', ''
	])('leaves out %s', path => {
		expect(isPrivatePath(path)).toBe(false);
	});
});
