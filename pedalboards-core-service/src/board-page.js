// Page of a public pedalboard on the site, `/b/<slug>` (decision 0018). Link previews are built by
// robots that read the HTML without running its scripts, so the Worker reads the page of the site
// from Cloudflare Pages and writes the title and the Open Graph tags of the board into it. The site
// then draws the page as for any other address.
import { BOARD_PAGE_PATH_START } from './constants.js';
import { findPublicBoard } from './db/boards.js';
import { isBoardSlug } from './utils/board-input.js';
import { buildPreviewDescription, buildPreviewTitle } from './utils/board-preview.js';

/**
 * Path of the page that Pages serves for every address of the site, its index.html. The route of
 * the Worker does not cover it, so that reading it can never call the Worker again.
 */
const SITE_PAGE_PATH = '/';

/** Status of the page of a board that is not public, which robots then leave out */
const NOT_FOUND_STATUS = 404;

/** Header of the page that names its content, which the new content no longer matches */
const ETAG_HEADER = 'ETag';

/** Characters that end or open markup in a quoted attribute, and how they are written there */
const ATTRIBUTE_ESCAPES = Object.freeze({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' });

/**
 * Writes a text so that it stays the value of a quoted attribute of new markup.
 *
 * @param {string} value - The text.
 * @returns {string} The text, its `&`, `"`, `<` and `>` escaped.
 */
const escapeAttribute = value => value.replace(/[&"<>]/g, character => ATTRIBUTE_ESCAPES[character]);

/**
 * Reads the page of the site from Pages.
 *
 * @callback FetchPage
 * @param {URL} url - Address of the page.
 * @param {RequestInit} init - Settings of the request.
 * @returns {Promise<Response>} The page.
 */

/**
 * Tells whether a path is one of the pages of the public pedalboards, whatever follows `/b/`.
 *
 * @param {string} pathname - Path of the request, such as `/b/k7mq2x9pa4re`.
 * @returns {boolean} Whether the Worker serves it as such a page.
 */
export const isBoardPagePath = pathname => pathname.startsWith(BOARD_PAGE_PATH_START);

/**
 * Reads the slug of the page of a public pedalboard from its path, which may end with a slash.
 *
 * @param {string} pathname - Path of the request.
 * @returns {string|null} The slug, or null when the path names none that createBoardSlug draws.
 */
export const readBoardPageSlug = pathname => {
	if (!isBoardPagePath(pathname)) return null;
	const slug = pathname.slice(BOARD_PAGE_PATH_START.length).replace(/\/$/, '');
	return isBoardSlug(slug) ? slug : null;
};

/**
 * Copies the headers of the page of the site, its security headers and its cache rule among them,
 * without its ETag, which named the page before its tags changed.
 *
 * @param {Response} page - Page of the site.
 * @returns {Headers} The headers to answer with.
 */
const toPageHeaders = page => {
	const headers = new Headers(page.headers);
	headers.delete(ETAG_HEADER);
	return headers;
};

/**
 * Builds the handler that sets the `content` of a meta tag. HTMLRewriter escapes the quotes of an
 * attribute, which keep the value inside it, but not its ampersands: escaping them first keeps a
 * text such as `R&amp;B` from reading as `R&B`.
 *
 * @param {string} content - Its new content, as the visitor should read it.
 * @returns {HTMLRewriterElementContentHandlers} The handler.
 */
const toContentWriter = content => ({
	element: element => {
		element.setAttribute('content', content.replaceAll('&', '&amp;'));
	}
});

/**
 * Writes the title and the Open Graph tags of a public pedalboard into the page of the site. The
 * page declares no `og:url`, as every address of the site serves it (#214): the Worker adds the
 * address of the board at the end of the head, and removes any `og:url` that the page still holds,
 * so that a preview never cites another page.
 *
 * @param {Object} params
 * @param {Response} params.page - Page of the site.
 * @param {import('./db/boards.js').PublicBoard} params.board - The pedalboard.
 * @param {string} params.url - Address of its page.
 * @returns {Response} The page of the board.
 */
const writeBoardTags = ({ page, board, url }) => {
	const title = buildPreviewTitle(board);
	const description = buildPreviewDescription(board);
	const rewritten = new HTMLRewriter()
		.on('title', {
			element: element => {
				element.setInnerContent(title);
			}
		})
		.on('meta[name="description"]', toContentWriter(description))
		.on('meta[property="og:title"]', toContentWriter(board.name))
		.on('meta[property="og:description"]', toContentWriter(description))
		.on('meta[property="og:url"]', {
			element: element => {
				element.remove();
			}
		})
		.on('head', {
			element: element => {
				element.append(`<meta property="og:url" content="${escapeAttribute(url)}">`, { html: true });
			}
		})
		.transform(page);
	return new Response(rewritten.body, { status: page.status, headers: toPageHeaders(page) });
};

/**
 * Serves the page of a public pedalboard: the page of the site with the tags of the board, or with
 * a 404 when no public board has the slug of the path, so that robots leave it out. When D1 fails,
 * the page of the site goes as it is: the site reads the board itself.
 *
 * @param {Object} params
 * @param {Request} params.request - Request of the visitor, for `/b/<slug>`.
 * @param {D1Database} params.db - Database of the accounts.
 * @param {FetchPage} [params.fetchPage] - Reads the page of the site; the fetch of the Worker by
 *   default, which a same-zone request sends to Pages.
 * @returns {Promise<Response>} The page.
 */
export const serveBoardPage = async ({ request, db, fetchPage = (url, init) => fetch(url, init) }) => {
	const { origin, pathname } = new URL(request.url);
	const page = await fetchPage(new URL(SITE_PAGE_PATH, origin), { headers: { Accept: 'text/html' } });
	if (!page.ok) return page;

	const slug = readBoardPageSlug(pathname);
	let board = null;
	try {
		board = slug ? await findPublicBoard({ db, slug }) : null;
	} catch (error) {
		console.error('The tags of a board page could not be read', error);
		return page;
	}
	if (!board) return new Response(page.body, { status: NOT_FOUND_STATUS, headers: toPageHeaders(page) });

	return writeBoardTags({ page, board, url: `${origin}${BOARD_PAGE_PATH_START}${slug}` });
};
