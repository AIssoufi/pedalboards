// Helpers
import {
  get,
  post,
  put,
  readErrorMessage,
  readRequestFailure,
  remove,
  sendJson
} from './request.helper';

const URL = 'http://localhost:8080/api/plugin/gate';

/**
 * Builds the response that the mocked fetch resolves with.
 * @param {Object} params
 * @param {number} [params.status=200] HTTP status of the response
 * @param {Function} [params.json] reads the body, as Response.json does
 * @returns {Object} the response
 */
const buildResponse = ({ status = 200, json = () => Promise.resolve({}) } = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  json
});

const respondWith = ({ status, body }) => {
  globalThis.fetch.mockResolvedValue(buildResponse({ status, json: () => Promise.resolve(body) }));
};

describe('RequestHelper', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('gives the body of a successful response', async () => {
    respondWith({ status: 200, body: { msg: 'plugin details', data: { _id: 'gate' } } });

    await expect(get(URL)).resolves.toEqual({
      msg: 'plugin details',
      data: { _id: 'gate' }
    });
  });

  it('gives an empty body when a successful response is not JSON', async () => {
    globalThis.fetch.mockResolvedValue(buildResponse({
      status: 204,
      json: () => Promise.reject(new SyntaxError('Unexpected end of JSON input'))
    }));

    await expect(remove(URL)).resolves.toEqual({});
  });

  it('rejects a non-2xx response with the message of the service and its status', async () => {
    respondWith({ status: 404, body: { msg: 'plugin not found' } });

    const error = await get(URL).catch(caught => caught);

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('plugin not found');
    expect(error.status).toBe(404);
    expect(error.requestLine).toEqual({ method: 'GET', path: '/api/plugin/gate' });
  });

  it('rejects the first status out of the 2xx range', async () => {
    respondWith({ status: 300, body: {} });

    await expect(get(URL)).rejects.toThrow('The request failed (300)');
  });

  it('rejects a non-2xx response without a message with its status', async () => {
    globalThis.fetch.mockResolvedValue(buildResponse({
      status: 502,
      json: () => Promise.reject(new SyntaxError('Unexpected token < in JSON'))
    }));

    await expect(put({ url: URL, body: new FormData() }))
      .rejects.toThrow('The request failed (502)');
  });

  it('ignores a message of the service that is not a text', async () => {
    respondWith({ status: 400, body: { msg: { code: 1 } } });

    await expect(post({ url: URL, body: new FormData() }))
      .rejects.toThrow('The request failed (400)');
  });

  it('rejects a request that never reaches the service', async () => {
    globalThis.fetch.mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await get(URL).catch(caught => caught);

    expect(error.message).toBe('The plugin service is not responding');
    expect(error.status).toBeUndefined();
    expect(error).toMatchObject({
      isNetworkError: true,
      requestLine: { method: 'GET', path: '/api/plugin/gate' }
    });
  });

  it('lets the browser set the content type of a form', async () => {
    const body = new FormData();

    respondWith({ status: 201, body: {} });
    await post({ url: URL, body });

    expect(globalThis.fetch).toHaveBeenCalledWith(URL, { method: 'POST', body });
  });

  it('sends a put without any header', async () => {
    const body = new FormData();

    respondWith({ status: 200, body: {} });
    await put({ url: URL, body });

    expect(globalThis.fetch).toHaveBeenCalledWith(URL, { method: 'PUT', body });
  });

  it('sends a get that skips the browser cache', async () => {
    respondWith({ status: 200, body: {} });
    await get(URL);

    expect(globalThis.fetch).toHaveBeenCalledWith(URL, { cache: 'no-store' });
  });

  it('sends a delete', async () => {
    respondWith({ status: 200, body: {} });
    await remove(URL);

    expect(globalThis.fetch).toHaveBeenCalledWith(URL, { method: 'DELETE' });
  });

  it('sends a post or a put without a body', async () => {
    respondWith({ status: 200, body: {} });
    await post({ url: URL });
    await put({ url: URL });

    expect(globalThis.fetch.mock.calls).toEqual([
      [URL, { method: 'POST', body: undefined }],
      [URL, { method: 'PUT', body: undefined }]
    ]);
  });

  it('accepts the address as a URL', async () => {
    const url = new window.URL(URL);

    respondWith({ status: 200, body: {} });
    await get(url);

    expect(globalThis.fetch).toHaveBeenCalledWith(url, { cache: 'no-store' });
  });

  it('rejects a request without an address, and never sends it', async () => {
    const requests = [
      get(undefined),
      get(''),
      post(),
      post(null),
      post({ body: new FormData() }),
      put(),
      put(null),
      put({ url: null }),
      remove(undefined)
    ];
    const errors = await Promise.all(requests.map(sent => sent.catch(caught => caught)));

    expect(errors.map(error => error.message)).toEqual(requests.map(() => 'The request failed'));
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});

describe('sendJson', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the body as JSON, with the method given', async () => {
    respondWith({ status: 200, body: { msg: 'member updated' } });

    await expect(sendJson({ url: URL, method: 'PATCH', json: { role: 'author' } })).resolves.toEqual({ msg: 'member updated' });
    expect(globalThis.fetch).toHaveBeenCalledWith(URL, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"role":"author"}'
    });
  });

  it('posts an empty object by default', async () => {
    respondWith({ status: 200, body: {} });

    await sendJson({ url: URL });

    expect(globalThis.fetch).toHaveBeenCalledWith(URL, expect.objectContaining({ method: 'POST', body: '{}' }));
  });

  it('rejects the message of a refusal, with its status', async () => {
    respondWith({ status: 409, body: { msg: 'this proposal is not waiting for a decision' } });

    const error = await sendJson({ url: URL, json: { decision: 'approve' } }).catch(caught => caught);

    expect(error.message).toBe('this proposal is not waiting for a decision');
    expect(error.status).toBe(409);
    expect(error.requestLine).toEqual({ method: 'POST', path: '/api/plugin/gate' });
  });

  it.each([undefined, null, {}])('refuses to send without an address (%j)', async (params) => {
    await expect(sendJson(params)).rejects.toThrow('The request failed');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});

describe('readErrorMessage', () => {
  it('gives the message of the error', () => {
    expect(readErrorMessage(new Error('plugin not found'))).toBe('plugin not found');
  });

  it('gives a generic message for an error without one', () => {
    expect(readErrorMessage(new Error(''))).toBe('The request failed');
    expect(readErrorMessage({ message: 404 })).toBe('The request failed');
  });

  it('gives a generic message without an error', () => {
    expect(readErrorMessage(undefined)).toBe('The request failed');
    expect(readErrorMessage(null)).toBe('The request failed');
  });
});

describe('RequestHelper request lines', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('names the method and the path of a failed request, without its query', async () => {
    respondWith({ status: 503, body: {} });

    const error = await remove(`${URL}?page=1`).catch(caught => caught);

    expect(error.requestLine).toEqual({ method: 'DELETE', path: '/api/plugin/gate' });
  });

  it('reads a relative address against the page', async () => {
    globalThis.fetch.mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await post({ url: '/api/plugins' }).catch(caught => caught);

    expect(error.requestLine).toEqual({ method: 'POST', path: '/api/plugins' });
  });

  it('keeps an address that it cannot read as it is', async () => {
    globalThis.fetch.mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await get('http://[bad').catch(caught => caught);

    expect(error.requestLine).toEqual({ method: 'GET', path: 'http://[bad' });
  });
});

describe('readRequestFailure', () => {
  const PLUGINS_LINE = { method: 'GET', path: '/api/plugins' };

  it.each([502, 503, 504])('tells that the API is unreachable for the status %p', status => {
    const error = Object.assign(new Error(`The request failed (${status})`), {
      status, requestLine: PLUGINS_LINE
    });

    expect(readRequestFailure(error)).toEqual({
      message: `The request failed (${status})`,
      isUnreachable: true,
      detail: `GET /api/plugins failed, status ${status}`
    });
  });

  it('tells that the API is unreachable when it gave no answer', () => {
    const error = Object.assign(new Error('The plugin service is not responding'), {
      isNetworkError: true, requestLine: PLUGINS_LINE
    });

    expect(readRequestFailure(error)).toMatchObject({
      isUnreachable: true, detail: 'GET /api/plugins failed, no answer'
    });
  });

  it.each([400, 404, 409, 500])('keeps the message of the API for the status %p', status => {
    const error = Object.assign(new Error('plugin not found'), {
      status, requestLine: PLUGINS_LINE
    });

    expect(readRequestFailure(error)).toMatchObject({
      message: 'plugin not found', isUnreachable: false
    });
  });

  it.each([
    ['without a request line', { status: 503 }],
    ['without a status', { requestLine: PLUGINS_LINE }],
    ['with a broken request line', { status: 503, requestLine: { method: 7, path: null } }]
  ])('tells no failed request %s', (_case, fields) => {
    expect(readRequestFailure(Object.assign(new Error('x'), fields)).detail).toBe('');
  });

  it.each([undefined, null, 'down', 42])('reads a failure from %p', error => {
    expect(readRequestFailure(error)).toEqual({
      message: 'The request failed', isUnreachable: false, detail: ''
    });
  });
});
