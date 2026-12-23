import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { isBoardPagePath, readBoardPageSlug, serveBoardPage } from './board-page.js';

const { DB: db } = env;

const SITE_ORIGIN = 'https://pedalboards.issoufi.fr';
const USER_ID = 'board-page-member';
const DATE = '2026-12-03T10:00:00.000Z';
const PUBLIC_SLUG = 'k7mq2x9pa4re';
const PRIVATE_SLUG = 'p4re9xk7mq2a';
const HIDDEN_SLUG = 'h4re9xk7mq2a';
const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: false }];

// The head of the page of the site, as Pages serves it for any address
const SITE_PAGE = `<!DOCTYPE html><html lang="en"><head>
<meta name="description" content="A catalogue of audio plugins.">
<meta property="og:type" content="website">
<meta property="og:title" content="Pedalboards">
<meta property="og:description" content="A catalogue of audio plugins.">
<meta property="og:url" content="https://pedalboards.issoufi.fr/">
<meta property="og:image" content="https://pedalboards.issoufi.fr/social-preview.jpg">
<title>Pedalboards</title>
</head><body><div id="root"></div></body></html>`;

// Headers of the page of the site: a security header, its cache rule and its ETag
const SITE_HEADERS = {
	'Content-Type': 'text/html; charset=utf-8',
	'Cache-Control': 'public, max-age=0, must-revalidate',
	'X-Frame-Options': 'DENY',
	ETag: '"site-page"'
};

// The same page as the site serves it since #214, without the og:url of its home page
const SITE_PAGE_WITHOUT_URL = SITE_PAGE.replace(/<meta property="og:url"[^>]*>\n/, '');

/**
 * Builds a reader of the page of the site that records the addresses it reads.
 *
 * @param {Object} [params]
 * @param {number} [params.status] - Status of the page, 200 by default.
 * @param {string} [params.page] - HTML of the page, SITE_PAGE by default.
 * @returns {import('vitest').Mock} The reader.
 */
const createPageReader = ({ status = 200, page = SITE_PAGE } = {}) => vi.fn(async () => new Response(page, { status, headers: SITE_HEADERS }));

/**
 * Serves the page of a path, with a reader of the page of the site.
 *
 * @param {Object} params
 * @param {string} params.path - Path of the request, such as `/b/k7mq2x9pa4re`.
 * @param {import('vitest').Mock} [params.fetchPage] - Reader of the page; a new one by default.
 * @param {Object} [params.database] - Database; the D1 of the tests by default.
 * @returns {Promise<{ status: number, headers: Headers, html: string, fetchPage: import('vitest').Mock }>}
 *   The answer, and the reader.
 */
const serve = async ({ path, fetchPage = createPageReader(), database = db }) => {
	const response = await serveBoardPage({ request: new Request(`${SITE_ORIGIN}${path}`), db: database, fetchPage });
	return { status: response.status, headers: response.headers, html: await response.text(), fetchPage };
};

/**
 * Reads the content of a meta tag of a page.
 *
 * @param {Object} params
 * @param {string} params.html - The page.
 * @param {string} params.selector - Its attribute, such as `property="og:title"`.
 * @returns {string|undefined} Its content, as written in the HTML.
 */
const readTag = ({ html, selector }) => html.match(new RegExp(`<meta ${selector} content="([^"]*)"`))?.[1];

beforeEach(async () => {
	await db.batch([
		db.prepare(`INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt)
			VALUES (?, 'Léa Martin', 'lea@board-page.test', 1, ?, ?)`).bind(USER_ID, DATE, DATE),
		...[['public', PUBLIC_SLUG, 1], ['private', PRIVATE_SLUG, 0]].map(([id, slug, isPublic]) => db
			.prepare(`INSERT INTO boards (id, userId, name, pedals, description, isPublic, slug, createdAt, updatedAt)
				VALUES (?, ?, 'Funky wah rig', ?, '', ?, ?, ?, ?)`)
			.bind(`board-page-${id}`, USER_ID, JSON.stringify(CHAIN), isPublic, slug, DATE, DATE)),
		db.prepare(`INSERT INTO boards (id, userId, name, pedals, description, isPublic, slug, createdAt, updatedAt, hiddenAt, hiddenReason)
			VALUES ('board-page-hidden', ?, 'Hidden rig', ?, '', 1, ?, ?, ?, ?, 'Spam.')`)
			.bind(USER_ID, JSON.stringify(CHAIN), HIDDEN_SLUG, DATE, DATE, DATE)
	]);
});

afterEach(async () => {
	await db.prepare('DELETE FROM users WHERE id = ?').bind(USER_ID).run();
});

describe('isBoardPagePath', () => {
	it.each([['/b/k7mq2x9pa4re', true], ['/b/', true], ['/b/x/y', true], ['/api/boards/x', false], ['/board', false], ['/', false]])(
		'tells %s: %s',
		(pathname, expected) => {
			expect(isBoardPagePath(pathname)).toBe(expected);
		}
	);
});

describe('readBoardPageSlug', () => {
	it.each([['/b/k7mq2x9pa4re', 'k7mq2x9pa4re'], ['/b/k7mq2x9pa4re/', 'k7mq2x9pa4re']])('reads %s', (pathname, expected) => {
		expect(readBoardPageSlug(pathname)).toBe(expected);
	});

	it.each(['/b/', '/b/k7mq2x9pa4re//', '/b/k7mq2x9pa4re/x', '/b/K7MQ2X9PA4RE', '/b/short', '/board', ''])('reads no slug in "%s"', pathname => {
		expect(readBoardPageSlug(pathname)).toBeNull();
	});
});

describe('serveBoardPage', () => {
	it('reads the page of the site at its root, never at an address of the route of the Worker', async () => {
		const { fetchPage } = await serve({ path: `/b/${PUBLIC_SLUG}` });

		expect(fetchPage).toHaveBeenCalledTimes(1);
		const [url, init] = fetchPage.mock.calls[0];
		expect(url.href).toBe(`${SITE_ORIGIN}/`);
		expect(init).toEqual({ headers: { Accept: 'text/html' } });
	});

	it('writes the title and the Open Graph tags of a public board', async () => {
		const { status, html } = await serve({ path: `/b/${PUBLIC_SLUG}` });

		const description = 'A pedalboard of 2 pedals by Léa Martin, shared on Pedalboards.';
		expect(status).toBe(200);
		expect(html).toContain('<title>Funky wah rig - Pedalboards</title>');
		expect(readTag({ html, selector: 'name="description"' })).toBe(description);
		expect(readTag({ html, selector: 'property="og:title"' })).toBe('Funky wah rig');
		expect(readTag({ html, selector: 'property="og:description"' })).toBe(description);
		expect(readTag({ html, selector: 'property="og:url"' })).toBe(`${SITE_ORIGIN}/b/${PUBLIC_SLUG}`);
		expect(readTag({ html, selector: 'property="og:image"' })).toBe(`${SITE_ORIGIN}/social-preview.jpg`);
		expect(html).toContain('<div id="root"></div>');
	});

	it('adds the address of the board to a page that declares none, as the site serves it', async () => {
		expect(SITE_PAGE_WITHOUT_URL).not.toContain('og:url');

		const { html } = await serve({ path: `/b/${PUBLIC_SLUG}`, fetchPage: createPageReader({ page: SITE_PAGE_WITHOUT_URL }) });

		expect(html.match(/property="og:url"/g)).toHaveLength(1);
		expect(readTag({ html, selector: 'property="og:url"' })).toBe(`${SITE_ORIGIN}/b/${PUBLIC_SLUG}`);
		expect(html.indexOf('property="og:url"')).toBeLessThan(html.indexOf('</head>'));
	});

	it('replaces the og:url of the home page, so that the page declares one address alone', async () => {
		const { html } = await serve({ path: `/b/${PUBLIC_SLUG}` });

		expect(html.match(/property="og:url"/g)).toHaveLength(1);
		expect(html).not.toContain(`content="${SITE_ORIGIN}/"`);
	});

	it('gives the address without its trailing slash', async () => {
		const { html } = await serve({ path: `/b/${PUBLIC_SLUG}/` });

		expect(readTag({ html, selector: 'property="og:url"' })).toBe(`${SITE_ORIGIN}/b/${PUBLIC_SLUG}`);
	});

	it('keeps the headers of the page of the site but its ETag', async () => {
		const { headers } = await serve({ path: `/b/${PUBLIC_SLUG}` });

		expect(headers.get('X-Frame-Options')).toBe('DENY');
		expect(headers.get('Cache-Control')).toBe('public, max-age=0, must-revalidate');
		expect(headers.get('Content-Type')).toBe('text/html; charset=utf-8');
		expect(headers.get('ETag')).toBeNull();
	});

	it('keeps the name and the description of the board inside their tags, as text', async () => {
		await db.prepare(`UPDATE boards SET name = '"><script>alert(1)</script>', description = 'R&amp;B & "soul" <b>'
			WHERE slug = ?`).bind(PUBLIC_SLUG).run();

		const { html } = await serve({ path: `/b/${PUBLIC_SLUG}` });

		// Inside a quoted value, only a quote could end the attribute: it is escaped, and the rest
		// stays text up to the closing quote
		expect(html).toContain('<meta property="og:title" content="&quot;><script>alert(1)</script>">');
		expect(html).toContain('<meta property="og:description" content="R&amp;amp;B &amp; &quot;soul&quot; <b>">');
		expect(html).toContain('<title>"&gt;&lt;script&gt;alert(1)&lt;/script&gt; - Pedalboards</title>');
		expect(html.match(/<script/g)).toHaveLength(1);
	});

	it.each([
		['a private board', `/b/${PRIVATE_SLUG}`],
		['a board that the owner hid', `/b/${HIDDEN_SLUG}`],
		['an unknown slug', '/b/unknownunkno'],
		['a slug that createBoardSlug cannot draw', '/b/K7MQ2X9PA4RE'],
		['a path without a slug', '/b/'],
		['a longer path', `/b/${PUBLIC_SLUG}/edit`]
	])('answers %s with the page of the site and a 404', async (label, path) => {
		const { status, html, headers } = await serve({ path });

		expect(status).toBe(404);
		expect(html).toBe(SITE_PAGE);
		expect(headers.get('X-Frame-Options')).toBe('DENY');
		expect(headers.get('ETag')).toBeNull();
	});

	it('gives the page of the site as it is when D1 fails, for the site to read the board itself', async () => {
		const failingDb = { prepare: () => { throw new Error('D1 down'); } };
		const logError = vi.spyOn(console, 'error').mockImplementation(() => {});

		const { status, html, headers } = await serve({ path: `/b/${PUBLIC_SLUG}`, database: failingDb });

		expect(status).toBe(200);
		expect(html).toBe(SITE_PAGE);
		expect(headers.get('ETag')).toBe('"site-page"');
		expect(logError).toHaveBeenCalledTimes(1);
	});

	it('gives the answer of Pages when the page of the site fails', async () => {
		const { status, html } = await serve({ path: `/b/${PUBLIC_SLUG}`, fetchPage: createPageReader({ status: 503 }) });

		expect(status).toBe(503);
		expect(html).toBe(SITE_PAGE);
	});
});
