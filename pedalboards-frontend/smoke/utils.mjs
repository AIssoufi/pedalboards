// Dependencies
import net from 'node:net';

// Constants
import {
  ANY_FREE_PORT,
  API_PATH_PREFIX,
  DETAILS_CHUNK_PATHNAME_PATTERN,
  HEADERS_PATTERN_TOKEN,
  JOINED_VALUES_SEPARATOR,
  PATTERN_TOKEN_SOURCES,
  PLACEHOLDER,
  PLUGIN_PATHNAME_PATTERN,
  PREVIEW_HOST,
  SPLAT
} from './constants.mjs';

/**
 * Asks the system for a free TCP port by listening on any free port, then releases it.
 *
 * @returns {Promise<number>} A port that was free when the function ran.
 */
const findFreePort = () => new Promise((resolve, reject) => {
  const probe = net.createServer();

  probe.once('error', reject);
  probe.listen(ANY_FREE_PORT, PREVIEW_HOST, () => {
    const { port } = probe.address();

    probe.close(() => resolve(port));
  });
});

/**
 * Tells whether a URL is a route of the API: on the origin of the preview server, as the sign-in
 * calls it, or on the origin of the live site, as the build calls the plugins.
 *
 * @param {URL} url - URL of a request.
 * @returns {boolean} Whether its path starts with /api/.
 */
const isApiUrl = url => url.pathname.startsWith(API_PATH_PREFIX);

/**
 * Tells whether a URL is the route of the API that answers one plugin, on any origin.
 *
 * @param {URL} url - URL of a request.
 * @returns {boolean} Whether its path is /api/plugin/ followed by an id.
 */
const isPluginApiUrl = url => PLUGIN_PATHNAME_PATTERN.test(url.pathname);

/**
 * Tells whether a URL is the script of the chunk that holds the details of a plugin, which the
 * page of a plugin downloads while it fetches the plugin.
 *
 * @param {URL} url - URL of a request.
 * @returns {boolean} Whether its path is /assets/pedalboard-details- followed by a hash and .js.
 */
const isDetailsChunkUrl = url => DETAILS_CHUNK_PATHNAME_PATTERN.test(url.pathname);

/**
 * Measures the sideways scroll of the page, run in the browser: how much wider the page is than
 * the viewport, and the first elements whose right edge sticks out of it, named by their tag and
 * their classes (`div.plugin-card`), to tell where the extra width comes from. Self-contained,
 * since Playwright sends its source to the browser.
 *
 * @param {number} maxElements - Most elements to name.
 * @returns {{ overflow: number, overflowingElements: string[] }} The extra width, in pixels, and
 *   the elements that stick out.
 */
const measureSidewaysScroll = (maxElements) => {
  const { scrollWidth, clientWidth } = document.documentElement;
  const overflowingElements = [...document.body.querySelectorAll('*')]
    .filter(element => element.getBoundingClientRect().right > clientWidth)
    .slice(0, maxElements)
    .map(element => [element.localName, ...element.classList].join('.'));

  return { overflow: scrollWidth - clientWidth, overflowingElements };
};

/**
 * Describes a message of the console for the report of a failed test, with the URL it names.
 *
 * @param {import('@playwright/test').ConsoleMessage} message - Message of the console.
 * @returns {string} Its text, and its URL when it has one.
 */
const describeConsoleMessage = (message) => {
  const { url } = message.location();

  return url ? `${message.text()} (${url})` : message.text();
};

/**
 * Gives the regular expression source of a piece of a path pattern of a headers file.
 *
 * @param {string} piece - The splat, a placeholder, or the text between them.
 * @returns {string} `.*` for the splat, one segment for a placeholder, the text escaped otherwise.
 */
const toPatternSource = (piece) => {
  if (piece === SPLAT) {
    return PATTERN_TOKEN_SOURCES.SPLAT;
  }
  if (PLACEHOLDER.test(piece)) {
    return PATTERN_TOKEN_SOURCES.PLACEHOLDER;
  }
  return RegExp.escape(piece);
};

/**
 * @typedef {Object} MatchesHeadersPatternParams
 * @property {unknown} [pattern] - Path pattern of a rule of the headers file, such as `/assets/*`.
 * @property {unknown} [pathname] - Path of a request, such as `/plugins`.
 */

/**
 * Tells whether a path pattern of a Cloudflare Pages headers file matches the whole path of a
 * request: the splat `*` matches any text, slashes included, a placeholder such as `:id` matches
 * one segment, and every other character matches itself.
 *
 * @param {MatchesHeadersPatternParams | null} [params]
 * @returns {boolean} False when the pattern or the path is not a string, and for a pattern that
 *   does not start with `/`, such as a pattern of a full URL, which the smoke test does not serve.
 * @example
 * matchesHeadersPattern({ pattern: '/assets/*', pathname: '/assets/index.js' }); // true
 * matchesHeadersPattern({ pattern: '/plugin/:id', pathname: '/plugin/a/b' }); // false
 */
const matchesHeadersPattern = (params) => {
  const { pattern, pathname } = params ?? {};
  const isPathPattern = typeof pattern === 'string' && pattern.startsWith('/');
  const isPath = typeof pathname === 'string';

  if (!isPathPattern || !isPath) {
    return false;
  }

  const source = pattern.split(HEADERS_PATTERN_TOKEN).map(toPatternSource).join('');

  return new RegExp(`^${source}$`).test(pathname);
};

/**
 * Tells whether a header read from a headers file has a name and a value to send.
 *
 * @param {unknown} header - Header of a rule.
 * @returns {boolean} True for a non-blank string name and a string value, empty or not.
 */
const isSentHeader = header => (
  typeof header?.name === 'string' && header.name.trim() !== '' && typeof header.value === 'string'
);

/**
 * @typedef {Object} FindPathHeadersParams
 * @property {import('../scripts/utils.mjs').HeadersRule[]} [rules] - Rules of the headers file,
 *   as `parseHeadersRules` reads them.
 * @property {unknown} [pathname] - Path of the request, such as `/plugins`.
 */

/**
 * Gathers the headers that Cloudflare Pages adds to the answer of a path: those of every rule
 * whose pattern matches the path. A header that several rules set gets their values joined with a
 * comma, in the order of the file.
 *
 * @param {FindPathHeadersParams | null} [params]
 * @returns {Record<string, string>} The headers by name in lower case, empty when no rule matches,
 *   or when the rules are not a list. Rules and headers of the wrong shape are skipped.
 * @example
 * findPathHeaders({ rules: parseHeadersRules('/*\n  X-Frame-Options: DENY'), pathname: '/' });
 * // { 'x-frame-options': 'DENY' }
 */
const findPathHeaders = (params) => {
  const { rules, pathname } = params ?? {};
  const readRules = Array.isArray(rules) ? rules : [];
  const isRuleOfPath = rule => matchesHeadersPattern({ pattern: rule?.pattern, pathname });
  const headers = readRules
    .filter(isRuleOfPath)
    .flatMap(rule => (Array.isArray(rule.headers) ? rule.headers : []))
    .filter(isSentHeader);
  const headersByName = Object.groupBy(headers, ({ name }) => name.trim().toLowerCase());

  return Object.fromEntries(Object.entries(headersByName).map(([name, sameNameHeaders]) => [
    name,
    sameNameHeaders.map(({ value }) => value).join(JOINED_VALUES_SEPARATOR)
  ]));
};

export {
  describeConsoleMessage,
  findFreePort,
  findPathHeaders,
  isApiUrl,
  isDetailsChunkUrl,
  isPluginApiUrl,
  matchesHeadersPattern,
  measureSidewaysScroll
};
