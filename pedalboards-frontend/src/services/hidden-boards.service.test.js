// Services
import { getBoard, setHidden } from './hidden-boards.service';

// Utils
import { jsonResponse } from '../test-utils/fetch';

const BOARD = {
  slug: 'k7mq2x9pa4re', name: 'Funky wah rig', isHidden: true, hiddenReason: 'Spam.', isOwnBoard: false
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('getBoard', () => {
  it('reads a board as the owner sees it, on the origin of the site', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: { data: BOARD } }));

    await expect(getBoard('k7mq2x9pa4re')).resolves.toEqual({ data: BOARD });
    expect(window.fetch).toHaveBeenCalledWith('/api/admin/boards/k7mq2x9pa4re', undefined);
  });

  it('encodes the slug in the path', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: { data: BOARD } }));

    await getBoard('a/b?c');

    expect(window.fetch).toHaveBeenCalledWith('/api/admin/boards/a%2Fb%3Fc', undefined);
  });

  it('rejects for anyone but the owner', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ status: 403, body: { msg: 'your account cannot do this' } }));

    await expect(getBoard('k7mq2x9pa4re')).rejects.toMatchObject({ status: 403 });
  });
});

describe('setHidden', () => {
  /**
   * Gives the method and the body of the request sent.
   *
   * @returns {{ method: string, body: unknown }} The method and the parsed body.
   */
  const readSent = () => {
    const [, init] = window.fetch.mock.calls[0];
    return { method: init.method, body: JSON.parse(init.body) };
  };

  it('hides a board with the reason', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: { data: BOARD } }));

    await expect(setHidden({ slug: 'k7mq2x9pa4re', isHidden: true, reason: 'Spam.' })).resolves.toEqual({ data: BOARD });
    expect(window.fetch.mock.calls[0][0]).toBe('/api/admin/boards/k7mq2x9pa4re');
    expect(readSent()).toEqual({ method: 'PATCH', body: { isHidden: true, reason: 'Spam.' } });
  });

  it('shows a board again without a reason', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: { data: { ...BOARD, isHidden: false } } }));

    await setHidden({ slug: 'k7mq2x9pa4re', isHidden: false, reason: 'ignored' });

    expect(readSent()).toEqual({ method: 'PATCH', body: { isHidden: false } });
  });

  it('rejects with the status of a refusal', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ status: 404, body: { msg: 'pedalboard not found' } }));

    await expect(setHidden({ slug: 'k7mq2x9pa4re', isHidden: false })).rejects.toMatchObject({ status: 404 });
  });
});
