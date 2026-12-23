import { answerApiRequest } from './fixture-api.mjs';

const API_ORIGIN = 'https://pedalboards.issoufi.fr';

const GATE = {
  _id: 'abgate',
  name: 'abGate',
  label: 'Gate',
  brand: 'Antanas',
  categories: ['Dynamics', 'Gate'],
  systems: { linux: ['lv2'] }
};
const DELAY = {
  _id: 'gx/delay',
  name: 'GxDelay',
  label: 'Delay',
  brand: 'Guitarix',
  categories: ['Delay'],
  systems: { linux: ['lv2'], windows: [] }
};
const REVERB = {
  _id: 'tap-reverb',
  name: 'TAP Reverb',
  label: 'Reverberator',
  brand: 'TAP',
  categories: ['Reverb'],
  systems: null
};
const PLUGINS = [GATE, DELAY, REVERB];

/**
 * Asks the fixture API for a route of the live origin.
 *
 * @param {Object} params
 * @param {string} params.route - Path and query of the request.
 * @param {unknown} [params.plugins] - Fixture plugins.
 * @returns {import('./fixture-api.mjs').FixtureAnswer} The answer.
 */
const ask = ({ route, plugins = PLUGINS }) => answerApiRequest({ url: `${API_ORIGIN}${route}`, plugins });

/**
 * Asks the fixture API for a page of plugins and gives the ids of the plugins answered.
 *
 * @param {string} query - Query of the request, without its `?`.
 * @returns {string[]} The ids of the plugins of the page.
 */
const askIds = query => ask({ route: `/api/plugins?${query}` }).body.data.map(({ _id }) => _id);

describe('answerApiRequest', () => {
  it('answers a null session, a visitor signed out, on any origin', () => {
    expect(answerApiRequest({ url: 'http://127.0.0.1:4173/api/auth/get-session', plugins: PLUGINS }))
      .toEqual({ status: 200, body: null });
  });

  it('reads a URL object as its text', () => {
    expect(answerApiRequest({ url: new URL(`${API_ORIGIN}/api/plugin/abgate`), plugins: PLUGINS }).body.data)
      .toBe(GATE);
  });

  describe('facets', () => {
    it('counts the plugins of each brand and each category, sorted by name', () => {
      const { status, body } = ask({
        route: '/api/facets', plugins: [...PLUGINS, { _id: 'x', brand: 'TAP', categories: ['Delay'] }]
      });

      expect(status).toBe(200);
      expect(body.data).toEqual({
        brands: [
          { name: 'Antanas', count: 1 }, { name: 'Guitarix', count: 1 }, { name: 'TAP', count: 2 }
        ],
        categories: [
          { name: 'Delay', count: 2 },
          { name: 'Dynamics', count: 1 },
          { name: 'Gate', count: 1 },
          { name: 'Reverb', count: 1 }
        ]
      });
    });

    it('leaves out a plugin without a brand or categories', () => {
      expect(ask({ route: '/api/facets', plugins: [{ _id: 'bare' }] }).body.data).toEqual({ brands: [], categories: [] });
    });

    it('answers no facet without plugins', () => {
      expect(ask({ route: '/api/facets', plugins: [] }).body.data).toEqual({ brands: [], categories: [] });
    });
  });

  describe('a page of plugins', () => {
    it('answers every plugin in the order of the fixtures, with their counts', () => {
      expect(ask({ route: '/api/plugins?page=1&pagesize=10' }).body).toEqual({
        msg: 'plugins found', data: PLUGINS, count: 3, currentPage: 1, numberPages: 1
      });
    });

    it('answers the asked page', () => {
      expect(ask({ route: '/api/plugins?page=2&pagesize=2' }).body).toMatchObject({
        data: [REVERB], count: 3, currentPage: 2, numberPages: 2
      });
    });

    it('answers an empty page past the last one', () => {
      expect(ask({ route: '/api/plugins?page=9&pagesize=2' }).body).toMatchObject({ data: [], count: 3, currentPage: 9 });
    });

    it.each(['', 'page=abc', 'page=0', 'page=-1', 'page=1.5', 'page='])(
      'reads the first page of 10 plugins for "%s"',
      (query) => {
        expect(ask({ route: `/api/plugins?${query}` }).body).toMatchObject({ currentPage: 1, numberPages: 1 });
      }
    );

    it('lowers a page size above 100 to 100', () => {
      const plugins = Array.from({ length: 150 }, (_, index) => ({ _id: `p${index}` }));

      expect(ask({ route: '/api/plugins?page=1&pagesize=500', plugins }).body).toMatchObject({ count: 150, numberPages: 2 });
    });

    it('finds a searched text in any of the searched fields, the case aside', () => {
      expect(askIds('filterby[name]=GATE&filterby[label]=GATE')).toEqual(['abgate']);
      expect(askIds('filterby[name]=verb&filterby[label]=verb')).toEqual(['tap-reverb']);
    });

    it('finds a searched text among the categories', () => {
      expect(askIds('filterby[categories]=dyna')).toEqual(['abgate']);
    });

    it('finds nothing in a field that the plugins lack', () => {
      expect(askIds('filterby[author]=gate')).toEqual([]);
    });

    it('lists the plugins of a category, the case aside', () => {
      expect(askIds('category=delay')).toEqual(['gx/delay']);
    });

    it('lists the plugins of any of the brands asked', () => {
      expect(askIds('brand=TAP&brand=antanas')).toEqual(['abgate', 'tap-reverb']);
    });

    it('lists the plugins known to run on one of the systems asked, whatever their formats', () => {
      expect(askIds('system=linux')).toEqual(['abgate', 'gx/delay']);
      expect(askIds('system=Windows')).toEqual(['gx/delay']);
      expect(askIds('system=macos&system=windows')).toEqual(['gx/delay']);
    });

    it('lists no plugin for a system that no plugin has', () => {
      expect(askIds('system=macos')).toEqual([]);
      expect(askIds('system=toString')).toEqual([]);
    });

    it('leaves out of a system the plugins without any', () => {
      const { body } = ask({ route: '/api/plugins?system=linux', plugins: [{ _id: 'bare' }, REVERB] });

      expect(body).toMatchObject({ data: [], count: 0 });
    });

    it('lists the plugins of the ids asked', () => {
      expect(askIds('id=tap-reverb&id=gx%2Fdelay&id=unknown')).toEqual(['gx/delay', 'tap-reverb']);
    });

    it('combines the search and the filters', () => {
      expect(askIds('filterby[name]=g&category=Gate')).toEqual(['abgate']);
      expect(askIds('filterby[name]=g&brand=TAP')).toEqual([]);
      expect(askIds('filterby[name]=gx&system=windows&category=delay')).toEqual(['gx/delay']);
      expect(askIds('system=windows&brand=antanas')).toEqual([]);
    });

    it('ignores the sort', () => {
      expect(askIds('orderby=brand-desc')).toEqual(['abgate', 'gx/delay', 'tap-reverb']);
    });

    it('answers an empty page without fixtures', () => {
      expect(ask({ route: '/api/plugins', plugins: 'not a list' }).body).toMatchObject({ data: [], count: 0, numberPages: 0 });
    });
  });

  describe('one plugin', () => {
    it('answers the plugin of the id', () => {
      expect(ask({ route: '/api/plugin/abgate' })).toEqual({ status: 200, body: { msg: 'plugin details', data: GATE } });
    });

    it('reads the id encoded in the last segment', () => {
      expect(ask({ route: '/api/plugin/gx%2Fdelay' }).body.data).toBe(DELAY);
    });

    it('answers a 404 for an unknown id, as the API does', () => {
      expect(ask({ route: '/api/plugin/unknown' })).toEqual({ status: 404, body: { msg: 'plugin not found' } });
    });
  });

  it.each(['/api/me/boards', '/api/plugin/', '/api/plugin/a/b', '/api/pluginsx'])(
    'answers a 501 that names %s, a route without a fixture',
    (route) => {
      const { status, body } = ask({ route });

      expect(status).toBe(501);
      expect(body.msg).toContain(route);
    }
  );

  it.each([undefined, null, '', 'not a URL', 42])('answers a 400 for the URL %s', (url) => {
    expect(answerApiRequest({ url, plugins: PLUGINS }).status).toBe(400);
  });

  it('answers a 400 without parameters', () => {
    expect(answerApiRequest().status).toBe(400);
  });
});
