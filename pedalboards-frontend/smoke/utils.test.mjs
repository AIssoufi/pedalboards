// Dependencies
import net from 'node:net';

// Utils
import { parseHeadersRules } from '../scripts/utils.mjs';
import {
  describeConsoleMessage,
  findFreePort,
  findPathHeaders,
  isApiUrl,
  isDetailsChunkUrl,
  isPluginApiUrl,
  matchesHeadersPattern,
  measureSidewaysScroll
} from './utils.mjs';

const VIEWPORT_WIDTH = 390;

/**
 * Gives the root element of jsdom, which has no layout, the widths of a page.
 *
 * @param {Object} params
 * @param {number} params.scrollWidth - Width of the content of the page.
 * @param {number} [params.clientWidth] - Width of the viewport.
 */
const setPageWidths = ({ scrollWidth, clientWidth = VIEWPORT_WIDTH }) => {
  Object.defineProperty(document.documentElement, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: clientWidth });
};

/**
 * Adds an element to the page, whose right edge jsdom gives at the asked place.
 *
 * @param {Object} params
 * @param {string} params.tag - Tag of the element.
 * @param {string[]} [params.classes] - Classes of the element.
 * @param {number} params.right - Right edge of the element, in pixels from the left of the page.
 */
const addElement = ({ tag, classes = [], right }) => {
  const element = document.createElement(tag);
  element.classList.add(...classes);
  element.getBoundingClientRect = () => ({ right });
  document.body.append(element);
};

describe('isApiUrl', () => {
  it.each([
    'https://pedalboards.issoufi.fr/api/plugins?page=1',
    'http://127.0.0.1:4173/api/auth/get-session',
    'https://example.com/api/'
  ])('takes %s for the API', (url) => {
    expect(isApiUrl(new URL(url))).toBe(true);
  });

  it.each([
    'https://api.moddevices.com/v2/lv2/plugins/1/screenshot/',
    'http://127.0.0.1:4173/plugins',
    'http://127.0.0.1:4173/apis/plugins',
    'http://127.0.0.1:4173/api',
    'http://127.0.0.1:4173/plugin/api/x'
  ])('does not take %s for the API', (url) => {
    expect(isApiUrl(new URL(url))).toBe(false);
  });
});

describe('isPluginApiUrl', () => {
  it.each([
    'https://pedalboards.issoufi.fr/api/plugin/abgate',
    'http://127.0.0.1:4173/api/plugin/a%2Fb%20c',
    'http://127.0.0.1:4173/api/plugin/abgate?fields=all'
  ])('takes %s for the route of one plugin', (url) => {
    expect(isPluginApiUrl(new URL(url))).toBe(true);
  });

  it.each([
    'https://pedalboards.issoufi.fr/api/plugins?page=1',
    'http://127.0.0.1:4173/api/plugin/',
    'http://127.0.0.1:4173/api/plugin/abgate/related',
    'http://127.0.0.1:4173/plugin/abgate',
    'http://127.0.0.1:4173/api/facets'
  ])('does not take %s for the route of one plugin', (url) => {
    expect(isPluginApiUrl(new URL(url))).toBe(false);
  });
});

describe('isDetailsChunkUrl', () => {
  it.each([
    'http://127.0.0.1:4173/assets/pedalboard-details-BsGgh1nx.js',
    'http://127.0.0.1:4173/assets/pedalboard-details-a_b-c1D2.js',
    'https://pedalboards.issoufi.fr/assets/pedalboard-details-BsGgh1nx.js?v=1'
  ])('takes %s for the script of the details chunk', (url) => {
    expect(isDetailsChunkUrl(new URL(url))).toBe(true);
  });

  it.each([
    ['its stylesheet', 'http://127.0.0.1:4173/assets/pedalboard-details-DbQBKzXX.css'],
    ['the main chunk', 'http://127.0.0.1:4173/assets/index-Cp1COBk7.js'],
    ['a chunk of a longer name', 'http://127.0.0.1:4173/assets/pedalboard-details-loading-BsGgh1nx.js'],
    ['a hash one character short', 'http://127.0.0.1:4173/assets/pedalboard-details-BsGgh1n.js'],
    ['a hash one character long', 'http://127.0.0.1:4173/assets/pedalboard-details-BsGgh1nxy.js'],
    ['a chunk outside the assets', 'http://127.0.0.1:4173/pedalboard-details-BsGgh1nx.js'],
    ['the source of the dev server', 'http://127.0.0.1:5173/src/components/pedalboard-details/index.jsx']
  ])('does not take %s for the script of the details chunk', (description, url) => {
    expect(isDetailsChunkUrl(new URL(url))).toBe(false);
  });
});

describe('describeConsoleMessage', () => {
  it('gives the text of the message and its URL', () => {
    const message = { text: () => 'Failed to load resource', location: () => ({ url: 'https://x.test/a' }) };

    expect(describeConsoleMessage(message)).toBe('Failed to load resource (https://x.test/a)');
  });

  it.each([undefined, ''])('gives the text alone for the URL %s', (url) => {
    const message = { text: () => 'boom', location: () => ({ url }) };

    expect(describeConsoleMessage(message)).toBe('boom');
  });
});

describe('measureSidewaysScroll', () => {
  afterEach(() => {
    document.body.replaceChildren();
    delete document.documentElement.scrollWidth;
    delete document.documentElement.clientWidth;
  });

  it('measures no sideways scroll for a page as wide as the viewport', () => {
    setPageWidths({ scrollWidth: VIEWPORT_WIDTH });
    addElement({ tag: 'main', right: VIEWPORT_WIDTH });

    expect(measureSidewaysScroll(5)).toEqual({ overflow: 0, overflowingElements: [] });
  });

  it('measures the extra width and names the elements that stick out, by tag and classes', () => {
    setPageWidths({ scrollWidth: 616 });
    addElement({ tag: 'main', right: VIEWPORT_WIDTH });
    addElement({ tag: 'article', classes: ['plugin-card', 'is-wide'], right: 616 });
    addElement({ tag: 'img', right: VIEWPORT_WIDTH + 1 });

    expect(measureSidewaysScroll(5)).toEqual({
      overflow: 226,
      overflowingElements: ['article.plugin-card.is-wide', 'img']
    });
  });

  it('names the first elements only, up to the maximum', () => {
    setPageWidths({ scrollWidth: 500 });
    ['a', 'b', 'c'].forEach(tag => addElement({ tag, right: 500 }));

    expect(measureSidewaysScroll(2).overflowingElements).toEqual(['a', 'b']);
  });

  it('measures an overflow that no element explains, hidden or out of the body', () => {
    setPageWidths({ scrollWidth: 400 });

    expect(measureSidewaysScroll(5)).toEqual({ overflow: 10, overflowingElements: [] });
  });
});

describe('matchesHeadersPattern', () => {
  const matches = (pattern, pathname) => matchesHeadersPattern({ pattern, pathname });

  it('matches every path with the splat alone, the root included', () => {
    expect(matches('/*', '/')).toBe(true);
    expect(matches('/*', '/plugins')).toBe(true);
    expect(matches('/*', '/plugin/a/b')).toBe(true);
  });

  it('matches any text with the splat, slashes included, and nothing else around it', () => {
    expect(matches('/assets/*', '/assets/')).toBe(true);
    expect(matches('/assets/*', '/assets/fonts/inter.woff2')).toBe(true);
    expect(matches('/assets/*', '/assets')).toBe(false);
    expect(matches('/assets/*', '/plugins/assets/a.js')).toBe(false);
    expect(matches('/*.js', '/assets/index.js')).toBe(true);
    expect(matches('/*.js', '/assets/index.json')).toBe(false);
  });

  it('matches the whole path only, without the splat', () => {
    expect(matches('/plugins', '/plugins')).toBe(true);
    expect(matches('/plugins', '/plugins/')).toBe(false);
    expect(matches('/plugins', '/plugin')).toBe(false);
    expect(matches('/plugin', '/plugins')).toBe(false);
  });

  it('matches one segment with a placeholder', () => {
    expect(matches('/plugin/:id', '/plugin/nekobi')).toBe(true);
    expect(matches('/plugin/:id', '/plugin/')).toBe(false);
    expect(matches('/plugin/:id', '/plugin/a/b')).toBe(false);
    expect(matches('/:kind/:id_2/edit', '/plugin/a/edit')).toBe(true);
  });

  it('matches the characters of a regular expression as themselves', () => {
    expect(matches('/a.b', '/a.b')).toBe(true);
    expect(matches('/a.b', '/axb')).toBe(false);
    expect(matches('/a+(b)?', '/a+(b)?')).toBe(true);
    expect(matches('/a+(b)?', '/aab')).toBe(false);
    expect(matches('/a:1', '/a:1')).toBe(true);
  });

  it('matches no path with a pattern of a full URL, which the smoke test does not serve', () => {
    expect(matches('https://pedalboards.issoufi.fr/*', '/plugins')).toBe(false);
    expect(matches('https://:project.pages.dev/*', '/plugins')).toBe(false);
  });

  it('matches nothing when the pattern or the path is empty, missing or not a string', () => {
    expect(matches('', '/')).toBe(false);
    expect(matches('/*', '')).toBe(false);
    expect(matches(undefined, '/')).toBe(false);
    expect(matches('/*', null)).toBe(false);
    expect(matches(42, '/')).toBe(false);
    expect(matches('/*', new URL('http://a.example/'))).toBe(false);
    expect(matchesHeadersPattern()).toBe(false);
    expect(matchesHeadersPattern(null)).toBe(false);
  });
});

describe('findPathHeaders', () => {
  const HEADERS_FILE = `/*
  X-Frame-Options: DENY
  Content-Security-Policy: default-src 'self'; img-src https://a.example

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/plugin/:id
  Link: </assets/a.css>; rel=preload

/*
  Link: </assets/b.css>; rel=preload
`;
  const rules = parseHeadersRules(HEADERS_FILE);

  it('gives the headers of every rule that matches the path, by name in lower case', () => {
    expect(findPathHeaders({ rules, pathname: '/plugins' })).toEqual({
      'x-frame-options': 'DENY',
      'content-security-policy': "default-src 'self'; img-src https://a.example",
      link: '</assets/b.css>; rel=preload'
    });
    expect(findPathHeaders({ rules, pathname: '/assets/index.js' })).toMatchObject({
      'x-frame-options': 'DENY',
      'cache-control': 'public, max-age=31536000, immutable'
    });
  });

  it('joins with a comma, in the order of the file, the values of a header set by several rules', () => {
    expect(findPathHeaders({ rules, pathname: '/plugin/nekobi' }).link)
      .toBe('</assets/a.css>; rel=preload, </assets/b.css>; rel=preload');
  });

  it('gives no headers when no rule matches the path', () => {
    expect(findPathHeaders({ rules: parseHeadersRules('/assets/*\n  X-A: 1'), pathname: '/plugins' }))
      .toEqual({});
  });

  it('keeps an empty value, and joins names that differ by their case or spaces only', () => {
    const handRules = [{ pattern: '/*', headers: [{ name: 'X-A', value: '' }, { name: ' x-a ', value: '1' }] }];

    expect(findPathHeaders({ rules: handRules, pathname: '/' })).toEqual({ 'x-a': ', 1' });
  });

  it('skips rules and headers of the wrong shape', () => {
    const badRules = [
      null,
      {},
      { pattern: '/*' },
      { pattern: '/*', headers: 'x-a' },
      { pattern: 42, headers: [{ name: 'x-b', value: '1' }] },
      {
        pattern: '/*',
        headers: [
          null,
          'x-c',
          { name: '', value: '1' },
          { name: '  ', value: '1' },
          { name: 'x-d' },
          { name: 'x-e', value: 1 }
        ]
      },
      { pattern: '/*', headers: [{ name: 'x-f', value: '1' }] }
    ];

    expect(findPathHeaders({ rules: badRules, pathname: '/' })).toEqual({ 'x-f': '1' });
  });

  it('gives no headers when the rules or the path are missing, empty or of the wrong type', () => {
    expect(findPathHeaders({ rules: [], pathname: '/' })).toEqual({});
    expect(findPathHeaders({ rules: 'x', pathname: '/' })).toEqual({});
    expect(findPathHeaders({ pathname: '/' })).toEqual({});
    expect(findPathHeaders({ rules })).toEqual({});
    expect(findPathHeaders({ rules, pathname: '' })).toEqual({});
    expect(findPathHeaders({ rules, pathname: 42 })).toEqual({});
    expect(findPathHeaders()).toEqual({});
    expect(findPathHeaders(null)).toEqual({});
  });
});

describe('findFreePort', () => {
  it('gives a port above 0 that a server can listen on', async () => {
    const port = await findFreePort();
    const server = net.createServer();

    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '127.0.0.1', resolve);
    });
    await new Promise(resolve => server.close(resolve));

    expect(port).toBeGreaterThan(0);
  });
});
