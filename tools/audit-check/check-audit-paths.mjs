// Audit check, run by the Repository tools job of the CI and by `pnpm check:audit-paths <report>`
// from the root: reads the report of `pnpm audit --json` and fails when an advisory reaches a
// package through another project than the CMS, printing each such path. Write the report first:
// `pnpm audit --json > audit.json`, whose exit code is 1 as soon as there is an advisory

import { readFile } from 'node:fs/promises';

import { ALLOWED_PROJECT } from './constants.mjs';
import {
  findPathsOutsideAllowedProject,
  formatCount,
  formatFailure,
  listAuditPaths,
  readAuditReport,
} from './utils.mjs';

/** Position of the path of the report among the arguments, after node and this script. */
const REPORT_ARGUMENT_INDEX = 2;

/**
 * Reads the report, prints each path outside ALLOWED_PROJECT and a summary, and sets the exit
 * code to 1 when there is one.
 *
 * @param {string | undefined} reportFile - Path of the report that `pnpm audit --json` wrote.
 * @returns {Promise<void>} Resolved once the report is checked.
 */
const checkAuditPaths = async (reportFile) => {
  if (!reportFile) {
    throw new Error('give the report of `pnpm audit --json` as argument');
  }

  const report = readAuditReport(await readFile(reportFile, 'utf8'));
  const failures = findPathsOutsideAllowedProject(report);
  const advisoryCount = Object.keys(report.advisories).length;
  const pathCount = listAuditPaths(report).length;
  const counts = [
    formatCount({ count: advisoryCount, one: 'advisory', many: 'advisories' }),
    formatCount({ count: pathCount, one: 'path', many: 'paths' }),
  ].join(', ');

  failures.forEach(failure => console.error(formatFailure(failure)));

  if (failures.length > 0) {
    const failureCount = formatCount({ count: failures.length, one: 'path', many: 'paths' });

    console.error(`Audit check failed: ${failureCount} outside ${ALLOWED_PROJECT} (${counts}).`);
    process.exitCode = 1;
    return;
  }

  console.log(`Audit check passed: no path outside ${ALLOWED_PROJECT} (${counts}).`);
};

checkAuditPaths(process.argv[REPORT_ARGUMENT_INDEX]).catch((error) => {
  console.error(`Audit check failed: ${error.message}`);
  process.exitCode = 1;
});
