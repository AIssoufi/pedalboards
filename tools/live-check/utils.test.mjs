import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BODY, CHECKS, ERROR_EXCERPT_LENGTH_CHARS } from './constants.mjs';
import {
  describeExpectation,
  describeRequestError,
  findProblem,
  formatExcerpt,
  formatResult,
  isKnownBody,
  parseJson,
} from './utils.mjs';

const PAGE = '<!DOCTYPE html><html lang="en"><head><title>Pedalboards</title></head></html>';

// Compares a 200 answer holding the body with a check of that expectation
const checkBody = ({ expectation, body }) => findProblem({
  check: { route: '/route', status: 200, body: expectation },
  status: 200,
  body,
});

describe('parseJson', () => {
  it('parses an object, an array and a number', () => {
    assert.deepEqual(parseJson('{"data":[1]}'), { data: [1] });
    assert.deepEqual(parseJson('[]'), []);
    assert.equal(parseJson('50'), 50);
  });

  it('returns undefined for HTML, an empty text or a missing body', () => {
    assert.equal(parseJson('<!DOCTYPE html>'), undefined);
    assert.equal(parseJson(''), undefined);
    assert.equal(parseJson(undefined), undefined);
  });
});

describe('findProblem', () => {
  it('passes an answer of the expected status when the check reads the status only', () => {
    const check = { route: '/api/plugin/does-not-exist', status: 404 };

    assert.equal(findProblem({ check, status: 404, body: '{"msg":"plugin not found"}' }), null);
  });

  it('fails an answer of another status, quoting its body', () => {
    const check = { route: '/api/plugin/does-not-exist', status: 404 };

    assert.equal(
      findProblem({ check, status: 200, body: '{"msg":"plugin details"}' }),
      'expected HTTP 404, got HTTP 200: {"msg":"plugin details"}',
    );
  });

  it('fails a wrong status before it reads the body', () => {
    const check = { route: '/', status: 200, body: BODY.HTML_TITLE };

    assert.equal(
      findProblem({ check, status: 502, body: 'error code: 502' }),
      'expected HTTP 200, got HTTP 502: error code: 502',
    );
  });

  it('fails a check whose body expectation is unknown, so a typo never passes', () => {
    const check = { route: '/', status: 200, body: 'html-titel' };

    assert.equal(
      findProblem({ check, status: 200, body: PAGE }),
      'unknown body expectation "html-titel" in the checks',
    );
  });

  describe('an HTML page with a <title>', () => {
    const expectation = BODY.HTML_TITLE;

    it('passes the page of the site', () => {
      assert.equal(checkBody({ expectation, body: PAGE }), null);
    });

    it('passes an upper case title, a title with attributes and one on several lines', () => {
      assert.equal(checkBody({ expectation, body: '<TITLE>Pedalboards</TITLE>' }), null);
      assert.equal(checkBody({ expectation, body: '<title data-rh="true">Plugins</title>' }), null);
      assert.equal(checkBody({ expectation, body: '<title>\n  Pedalboards\n</title>' }), null);
    });

    it('fails a page without a title, with an empty one or a blank one', () => {
      const failure = 'expected an HTML page with a <title>, got: ';

      assert.equal(checkBody({ expectation, body: '<html></html>' }), `${failure}<html></html>`);
      assert.equal(
        checkBody({ expectation, body: '<title></title>' }),
        `${failure}<title></title>`,
      );
      assert.equal(
        checkBody({ expectation, body: '<title>  </title>' }),
        `${failure}<title> </title>`,
      );
    });

    it('fails a <titles> tag, an unclosed title and an empty or missing body', () => {
      assert.notEqual(checkBody({ expectation, body: '<titles>x</titles>' }), null);
      assert.notEqual(checkBody({ expectation, body: '<title>Pedalboards' }), null);
      assert.equal(
        checkBody({ expectation, body: '' }),
        'expected an HTML page with a <title>, got: (empty body)',
      );
      assert.notEqual(checkBody({ expectation, body: undefined }), null);
    });
  });

  describe('JSON whose data is an array', () => {
    const expectation = BODY.DATA_ARRAY;

    it('passes a page of plugins, even an empty one', () => {
      assert.equal(checkBody({ expectation, body: '{"msg":"plugins found","data":[{}]}' }), null);
      assert.equal(checkBody({ expectation, body: '{"data":[]}' }), null);
    });

    it('fails an object, a bare array, a missing data, HTML and null', () => {
      assert.equal(
        checkBody({ expectation, body: '{"data":{}}' }),
        'expected JSON whose data is an array, got: {"data":{}}',
      );
      assert.notEqual(checkBody({ expectation, body: '[]' }), null);
      assert.notEqual(checkBody({ expectation, body: '{"msg":"plugins found"}' }), null);
      assert.notEqual(checkBody({ expectation, body: PAGE }), null);
      assert.notEqual(checkBody({ expectation, body: 'null' }), null);
    });
  });

  describe('JSON whose data is a number above 0', () => {
    const expectation = BODY.POSITIVE_COUNT;

    it('passes the number of plugins, from 1', () => {
      assert.equal(checkBody({ expectation, body: '{"msg":"plugins count","data":50}' }), null);
      assert.equal(checkBody({ expectation, body: '{"data":1}' }), null);
    });

    it('fails 0, a negative number, a number written as a string and a missing data', () => {
      assert.equal(
        checkBody({ expectation, body: '{"data":0}' }),
        'expected JSON whose data is a number above 0, got: {"data":0}',
      );
      assert.notEqual(checkBody({ expectation, body: '{"data":-1}' }), null);
      assert.notEqual(checkBody({ expectation, body: '{"data":"50"}' }), null);
      assert.notEqual(checkBody({ expectation, body: '{"data":null}' }), null);
      assert.notEqual(checkBody({ expectation, body: '50' }), null);
    });
  });

  describe('JSON whose data is an object', () => {
    const expectation = BODY.DATA_OBJECT;

    it('passes the details of a plugin', () => {
      const body = '{"msg":"plugin details","data":{"_id":"abgate","name":"abGate"}}';

      assert.equal(checkBody({ expectation, body }), null);
    });

    it('fails an array, null, a number and a body that is not JSON', () => {
      assert.equal(
        checkBody({ expectation, body: '{"data":[]}' }),
        'expected JSON whose data is an object, got: {"data":[]}',
      );
      assert.notEqual(checkBody({ expectation, body: '{"data":null}' }), null);
      assert.notEqual(checkBody({ expectation, body: '{"data":1}' }), null);
      assert.notEqual(checkBody({ expectation, body: '{"data":' }), null);
    });
  });
});

describe('formatExcerpt', () => {
  it('folds the white space of a body', () => {
    assert.equal(formatExcerpt('error code:\n\t 1101 \n'), 'error code: 1101');
  });

  it('keeps at most ERROR_EXCERPT_LENGTH_CHARS characters', () => {
    const excerpt = formatExcerpt('x'.repeat(ERROR_EXCERPT_LENGTH_CHARS + 10));

    assert.equal(excerpt.length, ERROR_EXCERPT_LENGTH_CHARS);
  });

  it('notes an empty, blank, null or missing body', () => {
    assert.equal(formatExcerpt(''), '(empty body)');
    assert.equal(formatExcerpt(' \n '), '(empty body)');
    assert.equal(formatExcerpt(null), '(empty body)');
    assert.equal(formatExcerpt(undefined), '(empty body)');
  });
});

describe('describeExpectation', () => {
  it('names the status and what the body holds', () => {
    assert.equal(
      describeExpectation({ route: '/', status: 200, body: BODY.HTML_TITLE }),
      'HTTP 200 and an HTML page with a <title>',
    );
  });

  it('names the status alone when the check reads no body, or an unknown one', () => {
    assert.equal(describeExpectation({ route: '/x', status: 404 }), 'HTTP 404');
    assert.equal(describeExpectation({ route: '/x', status: 200, body: 'other' }), 'HTTP 200');
  });
});

describe('describeRequestError', () => {
  it('adds the cause of a failed fetch', () => {
    const error = new TypeError('fetch failed', { cause: new Error('getaddrinfo ENOTFOUND x') });

    assert.equal(describeRequestError(error), 'fetch failed (getaddrinfo ENOTFOUND x)');
  });

  it('reads an error without a cause, or with a cause that is not an error', () => {
    const timeout = new DOMException('The operation was aborted due to timeout', 'TimeoutError');

    assert.equal(describeRequestError(timeout), 'The operation was aborted due to timeout');
    assert.equal(describeRequestError(new Error('x', { cause: 'y' })), 'x');
  });

  it('reads a rejection that is not an error', () => {
    assert.equal(describeRequestError('closed'), 'closed');
    assert.equal(describeRequestError(undefined), 'undefined');
  });
});

describe('formatResult', () => {
  const check = { route: '/api/plugins/count', status: 200, body: BODY.POSITIVE_COUNT };
  const url = 'https://pedalboards.issoufi.fr/api/plugins/count';

  it('writes a check that passed with what it checked', () => {
    assert.equal(
      formatResult({ check, url, problem: null }),
      'ok    GET /api/plugins/count: HTTP 200 and JSON whose data is a number above 0',
    );
  });

  it('writes a check that failed with its problem', () => {
    assert.equal(
      formatResult({ check, url, problem: 'expected HTTP 200, got HTTP 500: (empty body)' }),
      'FAIL  GET /api/plugins/count: expected HTTP 200, got HTTP 500: (empty body)',
    );
  });
});

describe('CHECKS', () => {
  it('requests each route once, from the root of the site', () => {
    const routes = CHECKS.map(({ route }) => route);

    assert.equal(new Set(routes).size, routes.length);
    routes.forEach(route => assert.match(route, /^\/(?!\/)/));
  });

  it('expects an HTTP status and only known bodies', () => {
    CHECKS.forEach(({ status, body }) => {
      assert.ok(Number.isInteger(status) && status >= 100 && status <= 599, `status ${status}`);
      assert.ok(body === undefined || isKnownBody(body), `body ${body}`);
    });
  });

  it('checks the pages, the API and a route of the API that must not be found', () => {
    assert.deepEqual(
      CHECKS.map(({ route, status }) => `${status} ${route}`),
      [
        '200 /',
        '200 /plugins',
        '200 /plugin/abgate',
        '200 /api/plugins?page=1&pagesize=10',
        '200 /api/plugins/count',
        '200 /api/plugin/abgate',
        '404 /api/plugin/does-not-exist',
      ],
    );
  });
});

describe('isKnownBody', () => {
  it('knows every expectation of BODY', () => {
    Object.values(BODY).forEach(name => assert.equal(isKnownBody(name), true));
  });

  it('refuses another name, a missing one and an inherited property', () => {
    assert.equal(isKnownBody('html'), false);
    assert.equal(isKnownBody(undefined), false);
    assert.equal(isKnownBody('toString'), false);
  });
});
