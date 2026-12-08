// The live check: requests each route of a list of checks, retries the ones that fail, and tells
// which ones still do not answer as expected

import { setTimeout as wait } from 'node:timers/promises';

import { ATTEMPTS, REQUEST_TIMEOUT_MS, RETRY_DELAY_MS, USER_AGENT } from './constants.mjs';
import { describeRequestError, findProblem } from './utils.mjs';

/**
 * @typedef {Object} RequestCheckParams
 * @property {import('./constants.mjs').LiveCheck} check - The check the answer must pass.
 * @property {string} url - Address of the route.
 * @property {number} requestTimeoutMs - Longest wait for the answer and its body.
 */

/**
 * Requests the route of a check once and compares the answer with what the check expects.
 *
 * @param {RequestCheckParams} params
 * @returns {Promise<string | null>} What was wrong, null when the answer passed the check.
 */
const requestCheck = async ({ check, url, requestTimeoutMs }) => {
  try {
    // The signal also bounds the reading of the body
    const answer = await fetch(url, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(requestTimeoutMs),
    });
    const body = await answer.text();

    return findProblem({ check, status: answer.status, body });
  } catch (error) {
    return `no answer: ${describeRequestError(error)}`;
  }
};

/**
 * @typedef {Object} RunCheckParams
 * @property {import('./constants.mjs').LiveCheck} check - The check.
 * @property {string} url - Address of the route.
 * @property {number} attempts - Attempts before the check fails, at least one.
 * @property {number} retryDelayMs - Pause between two attempts.
 * @property {number} requestTimeoutMs - Longest wait for one answer and its body.
 */

/**
 * Counts the attempts of a check: at least one, so that a wrong count never skips the request.
 *
 * @param {number} attempts - Attempts asked for.
 * @returns {number} The attempts when they are a whole number above 1, otherwise 1.
 */
const countAttempts = (attempts) => {
  const isRetrying = Number.isInteger(attempts) && attempts > 1;

  return isRetrying ? attempts : 1;
};

/**
 * Requests the route of a check until it passes or the attempts run out.
 *
 * @param {RunCheckParams} params
 * @returns {Promise<string | null>} What was wrong with the last answer, null once one passed.
 */
const runCheck = async ({ check, url, attempts, retryDelayMs, requestTimeoutMs }) => {
  const lastAttempt = countAttempts(attempts);
  let problem = null;

  for (let attempt = 1; attempt <= lastAttempt; attempt += 1) {
    problem = await requestCheck({ check, url, requestTimeoutMs });

    const isLastAttempt = attempt === lastAttempt;

    if (problem === null || isLastAttempt) break;

    await wait(retryDelayMs);
  }

  return problem;
};

/**
 * @typedef {Object} RunLiveCheckParams
 * @property {string} baseUrl - Address of the site, which the routes of the checks resolve against.
 * @property {readonly import('./constants.mjs').LiveCheck[]} checks - The checks to run.
 * @property {number} [attempts] - Attempts of each check before it fails.
 * @property {number} [retryDelayMs] - Pause between two attempts of a check.
 * @property {number} [requestTimeoutMs] - Longest wait for one answer and its body.
 */

/**
 * Runs every check at the same time, each one with its retries.
 *
 * @param {RunLiveCheckParams} params
 * @returns {Promise<import('./utils.mjs').CheckResult[]>} One result per check, in their order.
 * @example
 * const results = await runLiveCheck({ baseUrl: SITE_URL, checks: CHECKS });
 * const failures = results.filter(({ problem }) => problem !== null);
 */
export const runLiveCheck = ({
  baseUrl,
  checks,
  attempts = ATTEMPTS,
  retryDelayMs = RETRY_DELAY_MS,
  requestTimeoutMs = REQUEST_TIMEOUT_MS,
}) => Promise.all(checks.map(async (check) => {
  const url = new URL(check.route, baseUrl).href;
  const problem = await runCheck({ check, url, attempts, retryDelayMs, requestTimeoutMs });

  return { check, url, problem };
}));
