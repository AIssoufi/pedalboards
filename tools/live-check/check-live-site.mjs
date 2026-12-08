// Live check of the site, run every hour by the live check workflow and by `pnpm check:live-site`
// from the root: requests each route of CHECKS on the live site, retries the ones that fail, and
// fails when one of them still does not answer as expected

import { CHECKS, SITE_URL } from './constants.mjs';
import { runLiveCheck } from './live-check.mjs';
import { formatResult } from './utils.mjs';

/**
 * Runs the checks on the live site, prints one line per check and a summary, and sets the exit
 * code to 1 when a check failed.
 *
 * @returns {Promise<void>} Resolved once every check has run.
 */
const checkLiveSite = async () => {
  const results = await runLiveCheck({ baseUrl: SITE_URL, checks: CHECKS });
  const failures = results.filter(({ problem }) => problem !== null);

  results.forEach(result => console.log(formatResult(result)));

  if (failures.length > 0) {
    console.error(`Live check failed: ${failures.length} of ${results.length} checks on ${SITE_URL}.`);
    process.exitCode = 1;
    return;
  }

  console.log(`Live check passed: ${results.length} checks on ${SITE_URL}.`);
};

checkLiveSite().catch((error) => {
  console.error(`Live check failed: ${error.message}`);
  process.exitCode = 1;
});
