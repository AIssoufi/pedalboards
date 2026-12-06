// Constants
import { TURNSTILE_SCRIPT_URL } from './constants';

/**
 * Builds the error of a Turnstile check that failed, timed out or could not load.
 *
 * @param {string} message - What went wrong, for the console and the tests.
 * @returns {Error & { isCheckError: true }} The error, which the page that runs the check explains.
 */
export const createCheckError = message => Object.assign(new Error(message), { isCheckError: true });

/**
 * Loads the script of Turnstile once, whichever page asks for it first.
 *
 * @returns {Promise<Object>} The `turnstile` API of the script, or a rejection with a check error
 *   when the script fails to load.
 */
export const loadTurnstile = () => new Promise((resolve, reject) => {
  if (window.turnstile) {
    resolve(window.turnstile);
    return;
  }
  const loadedScript = document.querySelector(`script[src="${TURNSTILE_SCRIPT_URL}"]`);
  const script = loadedScript ?? document.createElement('script');
  script.addEventListener('load', () => {
    if (window.turnstile) resolve(window.turnstile);
    else reject(createCheckError('The Turnstile script gave no API'));
  }, { once: true });
  script.addEventListener('error', () => reject(createCheckError('The Turnstile script did not load')), { once: true });
  if (loadedScript) return;
  script.src = TURNSTILE_SCRIPT_URL;
  script.async = true;
  document.head.append(script);
});
