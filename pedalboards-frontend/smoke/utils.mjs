// Dependencies
import net from 'node:net';

// Constants
import {
  ANY_FREE_PORT, API_PATH_PREFIX, PLUGIN_PATHNAME_PATTERN, PREVIEW_HOST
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

export {
  describeConsoleMessage,
  findFreePort,
  isApiUrl,
  isPluginApiUrl,
  measureSidewaysScroll
};
