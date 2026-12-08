import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import { after, before, beforeEach, describe, it } from 'node:test';

import { CHECKS, USER_AGENT } from './constants.mjs';
import { runLiveCheck } from './live-check.mjs';

const HOST = '127.0.0.1';
const ANY_FREE_PORT = 0;
// Short enough to keep the tests fast, long enough for a loopback answer on a busy machine
const TEST_REQUEST_TIMEOUT_MS = 1000;
const NO_RETRY_DELAY_MS = 0;
const SLOW_ANSWER_DELAY_MS = 3000;

const PAGE = '<!DOCTYPE html><html lang="en"><head><title>Pedalboards</title></head></html>';
const PLUGIN = { _id: 'abgate', name: 'abGate', label: 'abGate', brand: 'Antanas' };

// What the live site answers on each route of CHECKS, as of December 2026
const LIVE_ANSWERS = {
  '/': { status: 200, type: 'text/html', body: PAGE },
  '/plugins': { status: 200, type: 'text/html', body: PAGE },
  '/plugin/abgate': { status: 200, type: 'text/html', body: PAGE },
  '/api/plugins?page=1&pagesize=10': {
    status: 200,
    type: 'application/json',
    body: JSON.stringify({ msg: 'plugins found', data: [PLUGIN] }),
  },
  '/api/plugins/count': {
    status: 200,
    type: 'application/json',
    body: JSON.stringify({ msg: 'plugins count', data: 50 }),
  },
  '/api/plugin/abgate': {
    status: 200,
    type: 'application/json',
    body: JSON.stringify({ msg: 'plugin details', data: PLUGIN }),
  },
  '/api/plugin/does-not-exist': {
    status: 404,
    type: 'application/json',
    body: JSON.stringify({ msg: 'plugin not found' }),
  },
};

const NOT_FOUND = { status: 404, type: 'text/plain', body: 'Not found' };
const SERVICE_UNAVAILABLE = { status: 503, type: 'text/plain', body: 'error code: 503' };

/** Answers of the test server by route; a function gives the answer of each request in turn. */
let answers = {};
/** Number of requests the test server received by route. */
let requestCounts = {};
/** User-Agent of the last request. */
let lastUserAgent;

const server = http.createServer((request, response) => {
  const route = request.url;
  const count = (requestCounts[route] ?? 0) + 1;
  const answer = answers[route];
  const { status, type, body, hangs } = typeof answer === 'function'
    ? answer(count)
    : answer ?? NOT_FOUND;

  requestCounts[route] = count;
  lastUserAgent = request.headers['user-agent'];

  if (hangs) {
    setTimeout(() => response.end(), SLOW_ANSWER_DELAY_MS).unref();
    return;
  }

  response.writeHead(status, { 'content-type': type });
  response.end(body);
});

let baseUrl;

// Runs the checks against the test server, without a pause between two attempts
const runOnTestServer = ({ checks = CHECKS, attempts = 3 } = {}) => runLiveCheck({
  baseUrl,
  checks,
  attempts,
  retryDelayMs: NO_RETRY_DELAY_MS,
  requestTimeoutMs: TEST_REQUEST_TIMEOUT_MS,
});

// Problems of the checks that failed, by route
const findFailures = results => Object.fromEntries(results
  .filter(({ problem }) => problem !== null)
  .map(({ check, problem }) => [check.route, problem]));

before(async () => {
  server.listen(ANY_FREE_PORT, HOST);
  await once(server, 'listening');
  baseUrl = `http://${HOST}:${server.address().port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

beforeEach(() => {
  answers = { ...LIVE_ANSWERS };
  requestCounts = {};
  lastUserAgent = undefined;
});

describe('runLiveCheck', () => {
  it('passes every check of CHECKS when the site answers as the live site does', async () => {
    const results = await runOnTestServer();

    assert.deepEqual(findFailures(results), {});
    assert.deepEqual(
      results.map(({ url }) => url),
      CHECKS.map(({ route }) => `${baseUrl}${route}`),
    );
  });

  it('fails the check whose expected status was changed by hand', async () => {
    const checks = CHECKS.map(check => (
      check.route === '/api/plugin/does-not-exist' ? { ...check, status: 200 } : check
    ));

    const results = await runOnTestServer({ checks });

    assert.deepEqual(findFailures(results), {
      '/api/plugin/does-not-exist':
        'expected HTTP 200, got HTTP 404: {"msg":"plugin not found"}',
    });
  });

  it('fails a page that the site no longer serves and an API that lost its data', async () => {
    delete answers['/plugins'];
    answers['/api/plugins/count'] = { status: 200, type: 'application/json', body: '{"data":0}' };

    const results = await runOnTestServer();

    assert.deepEqual(findFailures(results), {
      '/plugins': 'expected HTTP 200, got HTTP 404: Not found',
      '/api/plugins/count': 'expected JSON whose data is a number above 0, got: {"data":0}',
    });
  });

  it('passes a check whose next attempt succeeds after a failed one', async () => {
    answers['/api/plugins/count'] = attempt => (
      attempt === 1 ? SERVICE_UNAVAILABLE : LIVE_ANSWERS['/api/plugins/count']
    );

    const results = await runOnTestServer();

    assert.deepEqual(findFailures(results), {});
    assert.equal(requestCounts['/api/plugins/count'], 2);
    assert.equal(requestCounts['/'], 1);
  });

  it('fails a check after its last attempt, with the problem of the last answer', async () => {
    answers['/'] = () => SERVICE_UNAVAILABLE;

    const results = await runOnTestServer({ attempts: 3 });

    assert.deepEqual(findFailures(results), {
      '/': 'expected HTTP 200, got HTTP 503: error code: 503',
    });
    assert.equal(requestCounts['/'], 3);
  });

  for (const attempts of [1, 0, -2, 2.5, Number.NaN]) {
    it(`makes one attempt, then fails, when the attempts are ${attempts}`, async () => {
      answers['/'] = () => SERVICE_UNAVAILABLE;

      const results = await runOnTestServer({ checks: [CHECKS[0]], attempts });

      assert.equal(requestCounts['/'], 1);
      assert.notEqual(results[0].problem, null);
    });
  }

  it('fails a route that answers more slowly than the timeout', async () => {
    answers['/api/plugin/abgate'] = { hangs: true };

    const results = await runOnTestServer({ attempts: 1 });

    assert.match(
      findFailures(results)['/api/plugin/abgate'],
      /^no answer: The operation was aborted due to timeout/,
    );
  });

  it('fails every check of a host that refuses the connection', async () => {
    const closed = http.createServer();

    closed.listen(ANY_FREE_PORT, HOST);
    await once(closed, 'listening');
    const closedUrl = `http://${HOST}:${closed.address().port}`;
    closed.close();
    await once(closed, 'close');

    const results = await runLiveCheck({
      baseUrl: closedUrl,
      checks: CHECKS,
      attempts: 1,
      retryDelayMs: NO_RETRY_DELAY_MS,
      requestTimeoutMs: TEST_REQUEST_TIMEOUT_MS,
    });

    results.forEach(({ problem }) => assert.match(problem, /^no answer: fetch failed \(.*ECONNREFUSED/));
  });

  it('runs no request for an empty list of checks', async () => {
    assert.deepEqual(await runOnTestServer({ checks: [] }), []);
    assert.deepEqual(requestCounts, {});
  });

  it('names itself in the User-Agent of its requests', async () => {
    await runOnTestServer({ checks: [CHECKS[0]] });

    assert.equal(lastUserAgent, USER_AGENT);
  });
});
