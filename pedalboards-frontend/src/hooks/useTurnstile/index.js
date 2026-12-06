// Dependencies
import { useCallback, useEffect, useRef } from 'react';

// Constants
import { TURNSTILE_OPTIONS, TURNSTILE_TOKEN_TIMEOUT_MS } from '../../utils/turnstile/constants';

// Utils
import { createCheckError, loadTurnstile } from '../../utils/turnstile';

/**
 * Widget of Turnstile rendered in the page, with the API that drives it.
 *
 * @typedef {Object} TurnstileWidget
 * @property {Object} api - The `turnstile` API of the script.
 * @property {string} id - Id of the widget, which the API takes.
 */

/**
 * Turnstile check of a request for a sign-in link (decision 0017), on the sign-in page and in the
 * account settings: it loads the script, renders the widget in the element of `containerRef`, and
 * gives a fresh token for each request, since a token works once. Without a site key, it renders nothing and gives no token: the API then asks
 * for none. The widget is removed when the page leaves.
 *
 * @param {Object} [params]
 * @param {string} [params.siteKey] - Site key of the widget, public: the page shows it.
 * @returns {{
 *   containerRef: import('react').RefObject<HTMLElement>,
 *   getToken: () => Promise<string | undefined>
 * }} The ref of the element of the widget, and the function that runs the check. It resolves the
 *   token, undefined without a site key, or rejects with a check error when the check fails,
 *   times out or could not load.
 */
const useTurnstile = ({ siteKey = '' } = {}) => {
  const containerRef = useRef(null);
  // Resolves the widget once rendered, or null when the script could not load
  const widgetPromiseRef = useRef(null);
  // Check that waits for its token: the functions that settle it, and its timer
  const pendingRef = useRef(null);

  const settle = useCallback(({ token, error }) => {
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    clearTimeout(pending.timer);
    if (token) pending.resolve(token);
    else pending.reject(error);
  }, []);

  useEffect(() => {
    if (!siteKey) return undefined;
    let isMounted = true;
    let widget = null;

    widgetPromiseRef.current = loadTurnstile()
      .then((api) => {
        if (!isMounted || !containerRef.current) return null;
        const id = api.render(containerRef.current, {
          ...TURNSTILE_OPTIONS,
          sitekey: siteKey,
          callback: token => settle({ token }),
          // Returning true tells Turnstile that the page handles the error
          'error-callback': () => {
            settle({ error: createCheckError('The Turnstile check failed') });
            return true;
          },
          'timeout-callback': () => settle({ error: createCheckError('The Turnstile check timed out') })
        });
        widget = { api, id };
        return widget;
      })
      .catch(() => null);

    return () => {
      isMounted = false;
      widget?.api.remove(widget.id);
      widgetPromiseRef.current = null;
      settle({ error: createCheckError('The page left before the Turnstile check ended') });
    };
  }, [settle, siteKey]);

  const getToken = useCallback(async () => {
    if (!siteKey) return undefined;
    const widget = await widgetPromiseRef.current;
    if (!widget) throw createCheckError('The Turnstile widget is not ready');

    settle({ error: createCheckError('A new Turnstile check started') });
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => settle({ error: createCheckError('No Turnstile token came in time') }),
        TURNSTILE_TOKEN_TIMEOUT_MS
      );
      pendingRef.current = { resolve, reject, timer };
      widget.api.reset(widget.id);
      widget.api.execute(widget.id);
    });
  }, [settle, siteKey]);

  return { containerRef, getToken };
};

export default useTurnstile;
