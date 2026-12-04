// Utils
import { buildFailedRequestText } from './utils';

it('names the method, the page and the status of the failed request', () => {
  expect(buildFailedRequestText({ page: 1, status: 503 })).toBe('GET /api/plugins?page=1 failed, status 503');
  expect(buildFailedRequestText({ page: 4, status: 200 })).toBe('GET /api/plugins?page=4 failed, status 200');
});

it.each([null, undefined, 0, 99, 600, 503.5, '503'])('reads the status %j as no answer', (status) => {
  expect(buildFailedRequestText({ page: 2, status })).toBe('GET /api/plugins?page=2 failed, no answer');
});

it.each([undefined, null, 0, -1, 1.5, '3'])('reads the page %j as the first one', (page) => {
  expect(buildFailedRequestText({ page, status: 500 })).toBe('GET /api/plugins?page=1 failed, status 500');
});

it('reads no params as the first page without an answer', () => {
  expect(buildFailedRequestText()).toBe('GET /api/plugins?page=1 failed, no answer');
});
