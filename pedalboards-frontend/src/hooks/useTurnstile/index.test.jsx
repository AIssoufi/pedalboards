// Dependencies
import { act, render } from '@testing-library/react';

// Hooks
import useTurnstile from '.';

// Utils
import { loadTurnstile } from '../../utils/turnstile';

vi.mock('../../utils/turnstile', async importOriginal => ({
  ...(await importOriginal()),
  loadTurnstile: vi.fn()
}));

const SITE_KEY = '1x00000000000000000000BB';
const WIDGET_ID = 'widget-1';

/**
 * Builds a fake `turnstile` API, which keeps the options of the widget it renders.
 *
 * @returns {{ api: Object, getOptions: () => Object }} The API, and the options it got.
 */
const createApi = () => {
  let options = null;
  const api = {
    render: vi.fn((container, givenOptions) => {
      options = givenOptions;
      return WIDGET_ID;
    }),
    reset: vi.fn(),
    execute: vi.fn(),
    remove: vi.fn()
  };
  return { api, getOptions: () => options };
};

/**
 * Renders a page that uses the hook, and keeps what the hook gives.
 *
 * @param {Object} [params] - Parameters of the hook.
 * @returns {{ result: { current: ReturnType<typeof useTurnstile> }, unmount: Function }} What the
 *   hook gave at the last render, and the way to leave the page.
 */
const renderTurnstile = (params) => {
  const result = { current: null };
  const Page = () => {
    const turnstile = useTurnstile(params);
    result.current = turnstile;
    return <div ref={turnstile.containerRef} data-testid="widget" />;
  };
  const { unmount } = render(<Page />);
  return { result, unmount };
};

/** Lets the promises of the script and of the render settle. */
const flushPromises = () => act(async () => {});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

it('renders the widget once the script loads, to run when asked', async () => {
  const { api, getOptions } = createApi();
  loadTurnstile.mockResolvedValue(api);

  renderTurnstile({ siteKey: SITE_KEY });
  await flushPromises();

  expect(api.render).toHaveBeenCalledWith(expect.any(HTMLDivElement), expect.objectContaining({
    sitekey: SITE_KEY, execution: 'execute', appearance: 'interaction-only'
  }));
  expect(getOptions()['error-callback']()).toBe(true);
});

it('gives a fresh token on each request', async () => {
  const { api, getOptions } = createApi();
  loadTurnstile.mockResolvedValue(api);
  const { result } = renderTurnstile({ siteKey: SITE_KEY });
  await flushPromises();

  const first = result.current.getToken();
  await flushPromises();
  getOptions().callback('token-1');
  await expect(first).resolves.toBe('token-1');
  const second = result.current.getToken();
  await flushPromises();
  getOptions().callback('token-2');

  await expect(second).resolves.toBe('token-2');
  expect(api.reset).toHaveBeenCalledTimes(2);
  expect(api.execute).toHaveBeenCalledWith(WIDGET_ID);
});

it.each([
  ['fails', 'error-callback'],
  ['times out', 'timeout-callback']
])('rejects with a check error when the check %s', async (description, callbackName) => {
  const { api, getOptions } = createApi();
  loadTurnstile.mockResolvedValue(api);
  const { result } = renderTurnstile({ siteKey: SITE_KEY });
  await flushPromises();

  const token = result.current.getToken();
  await flushPromises();
  getOptions()[callbackName]();

  await expect(token).rejects.toMatchObject({ isCheckError: true });
});

it('gives up when no token comes in time', async () => {
  const { api } = createApi();
  loadTurnstile.mockResolvedValue(api);
  const { result } = renderTurnstile({ siteKey: SITE_KEY });
  await flushPromises();
  vi.useFakeTimers();

  const token = result.current.getToken();
  const outcome = expect(token).rejects.toMatchObject({ isCheckError: true });
  await vi.advanceTimersByTimeAsync(30000);

  await outcome;
});

it('rejects with a check error when the script could not load', async () => {
  loadTurnstile.mockRejectedValue(new Error('offline'));
  const { result } = renderTurnstile({ siteKey: SITE_KEY });
  await flushPromises();

  await expect(result.current.getToken()).rejects.toMatchObject({ isCheckError: true });
});

it('renders nothing and gives no token without a site key', async () => {
  const { result } = renderTurnstile();
  await flushPromises();

  await expect(result.current.getToken()).resolves.toBeUndefined();
  expect(loadTurnstile).not.toHaveBeenCalled();
});

it('removes the widget, and ends a waiting check, when the page leaves', async () => {
  const { api } = createApi();
  loadTurnstile.mockResolvedValue(api);
  const { result, unmount } = renderTurnstile({ siteKey: SITE_KEY });
  await flushPromises();
  const token = result.current.getToken();
  await flushPromises();

  unmount();

  expect(api.remove).toHaveBeenCalledWith(WIDGET_ID);
  await expect(token).rejects.toMatchObject({ isCheckError: true });
});

it('renders no widget when the page leaves before the script loads', async () => {
  const { api } = createApi();
  let finishLoading;
  loadTurnstile.mockReturnValue(new Promise((resolve) => { finishLoading = resolve; }));
  const { unmount } = renderTurnstile({ siteKey: SITE_KEY });

  unmount();
  finishLoading(api);
  await flushPromises();

  expect(api.render).not.toHaveBeenCalled();
});
