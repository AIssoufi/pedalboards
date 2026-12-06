// Utils
import { createCheckError, loadTurnstile } from '.';

// Constants
import { TURNSTILE_SCRIPT_URL } from './constants';

describe('createCheckError', () => {
  it('marks the error as one of the check', () => {
    const error = createCheckError('No token');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('No token');
    expect(error.isCheckError).toBe(true);
  });
});

describe('loadTurnstile', () => {
  const API = { render: vi.fn() };
  const findScripts = () => document.querySelectorAll(`script[src="${TURNSTILE_SCRIPT_URL}"]`);

  afterEach(() => {
    delete window.turnstile;
    findScripts().forEach(script => script.remove());
  });

  it('gives the API at once when the script already ran', async () => {
    window.turnstile = API;

    await expect(loadTurnstile()).resolves.toBe(API);
    expect(findScripts()).toHaveLength(0);
  });

  it('adds the script once, and gives the API to every caller once it loads', async () => {
    const first = loadTurnstile();
    const second = loadTurnstile();

    expect(findScripts()).toHaveLength(1);
    expect(findScripts()[0].async).toBe(true);
    window.turnstile = API;
    findScripts()[0].dispatchEvent(new Event('load'));
    await expect(first).resolves.toBe(API);
    await expect(second).resolves.toBe(API);
  });

  it('rejects with a check error when the script fails to load', async () => {
    const loading = loadTurnstile();

    findScripts()[0].dispatchEvent(new Event('error'));

    await expect(loading).rejects.toMatchObject({ isCheckError: true });
  });

  it('rejects with a check error when the script gives no API', async () => {
    const loading = loadTurnstile();

    findScripts()[0].dispatchEvent(new Event('load'));

    await expect(loading).rejects.toMatchObject({ isCheckError: true });
  });
});
