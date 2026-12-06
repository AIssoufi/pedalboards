/**
 * Script of Cloudflare Turnstile, which checks that a request for a sign-in link comes from a
 * person, on the sign-in page and in the account settings. The page renders the widget itself,
 * once the script has loaded.
 */
export const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/**
 * Settings of the widget: it runs when asked, on each request for a link. The site key sets the
 * Invisible mode, which shows nothing; were the key moved to the Managed mode, the widget would
 * still show only when a person must answer.
 */
export const TURNSTILE_OPTIONS = Object.freeze({ execution: 'execute', appearance: 'interaction-only' });

/** Longest wait for a token of Turnstile, in milliseconds, before the page gives up. */
export const TURNSTILE_TOKEN_TIMEOUT_MS = 30000;
