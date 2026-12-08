// Pure helpers of the audit check: how a `pnpm audit --json` report is read, which of its paths
// leave the CMS, and how the output of the check reads

import { ALLOWED_PROJECT, ERROR_EXCERPT_LENGTH_CHARS, PATH_SEPARATOR } from './constants.mjs';

/** Run of white space that an excerpt folds into one space. */
const WHITE_SPACE_PATTERN = /\s+/g;

/**
 * @typedef {Object} AuditFinding
 * @property {string} [version] - Installed version of the vulnerable package.
 * @property {string[]} [paths] - Each path from a project to that version, such as
 *   `pedalboards-cms>vite>esbuild`.
 */

/**
 * @typedef {Object} Advisory
 * @property {string} [module_name] - Name of the vulnerable package.
 * @property {string} [severity] - `low`, `moderate`, `high` or `critical`.
 * @property {string} [title] - What the vulnerability is.
 * @property {string} [url] - Page of the advisory.
 * @property {AuditFinding[]} [findings] - The vulnerable versions installed, with their paths.
 */

/**
 * @typedef {Object} AuditReport
 * @property {Record<string, Advisory>} advisories - The advisories by id, none when the audit is
 *   clean.
 */

/**
 * @typedef {Object} AuditPath
 * @property {string} path - Path from a project to the vulnerable package.
 * @property {Advisory} advisory - The advisory that reported it.
 */

/**
 * Tells whether a value is an object, neither null nor an array.
 *
 * @param {unknown} value - Any value.
 * @returns {boolean} True for an object such as a parsed JSON object.
 */
const isPlainObject = (value) => {
  const isObject = typeof value === 'object' && value !== null;

  return isObject && !Array.isArray(value);
};

/**
 * Reads a value as a list, so that a missing or malformed field of the report holds nothing.
 *
 * @param {unknown} value - A field of the report that should be an array.
 * @returns {unknown[]} The array, or an empty one for any other value.
 */
const asList = value => (Array.isArray(value) ? value : []);

/**
 * Shortens a text to quote it in a failure: white space folded, at most
 * ERROR_EXCERPT_LENGTH_CHARS characters.
 *
 * @param {string} text - The text, such as an unreadable report.
 * @returns {string} The excerpt.
 * @example
 * formatExcerpt('{\n  "error": 1\n}'); // '{ "error": 1 }'
 */
export const formatExcerpt = text => text
  .replace(WHITE_SPACE_PATTERN, ' ')
  .trim()
  .slice(0, ERROR_EXCERPT_LENGTH_CHARS);

/**
 * Reads the report that `pnpm audit --json` wrote. An empty or unreadable report throws, so that
 * an audit that failed, such as a registry that did not answer, never passes the check.
 *
 * @param {string | null | undefined} text - Content of the report.
 * @returns {AuditReport} The report, whose `advisories` is an object.
 * @throws {Error} When the text is empty, is not JSON or holds no `advisories` object.
 * @example
 * readAuditReport('{"advisories":{},"metadata":{}}'); // { advisories: {}, metadata: {} }
 */
export const readAuditReport = (text) => {
  const content = String(text ?? '');

  if (content.trim() === '') {
    throw new Error('the audit report is empty: pnpm audit failed before it wrote it');
  }

  let report;

  try {
    report = JSON.parse(content);
  } catch {
    throw new Error(`the audit report is not JSON: ${formatExcerpt(content)}`);
  }

  const hasAdvisories = isPlainObject(report) && isPlainObject(report.advisories);

  if (!hasAdvisories) {
    throw new Error(`the audit report holds no advisories: ${formatExcerpt(content)}`);
  }

  return report;
};

/**
 * Reads the project a path starts from: its first step.
 *
 * @param {string | null | undefined} auditPath - Path from a project to a vulnerable package.
 * @returns {string} The folder of the project, `.` for the root of the workspace, empty for a
 *   missing path.
 * @example
 * readProject('pedalboards-cms>vite>esbuild'); // 'pedalboards-cms'
 */
export const readProject = auditPath => String(auditPath ?? '').split(PATH_SEPARATOR)[0];

/**
 * Tells whether a path starts from another project than ALLOWED_PROJECT. The whole first step
 * counts, so that a project named `pedalboards-cms-next` is not taken for the CMS.
 *
 * @param {string | null | undefined} auditPath - Path from a project to a vulnerable package.
 * @returns {boolean} True for a path of another app, of `tools` or of the root, and for a missing
 *   path, which cannot prove that it starts in the CMS.
 */
export const isOutsideAllowedProject = auditPath => readProject(auditPath) !== ALLOWED_PROJECT;

/**
 * Lists every path of every advisory of a report. A missing or malformed list of findings or of
 * paths holds none, and a path that is not a text is left out.
 *
 * @param {AuditReport} report - The report, as readAuditReport returns it.
 * @returns {AuditPath[]} Each path with the advisory that reported it, in the order of the report.
 */
export const listAuditPaths = report => Object.values(report.advisories)
  .filter(isPlainObject)
  .flatMap(advisory => asList(advisory.findings)
    .filter(isPlainObject)
    .flatMap(finding => asList(finding.paths))
    .filter(auditPath => typeof auditPath === 'string')
    .map(auditPath => ({ path: auditPath, advisory })));

/**
 * Lists the paths of a report that start from another project than ALLOWED_PROJECT.
 *
 * @param {AuditReport} report - The report, as readAuditReport returns it.
 * @returns {AuditPath[]} The paths that fail the check, empty when every path is in the CMS.
 * @example
 * const report = readAuditReport(text);
 * const failures = findPathsOutsideAllowedProject(report);
 */
export const findPathsOutsideAllowedProject = report => listAuditPaths(report)
  .filter(({ path: auditPath }) => isOutsideAllowedProject(auditPath));

/**
 * Says which vulnerability an advisory reports, from the fields it holds.
 *
 * @param {Advisory} [advisory] - The advisory.
 * @returns {string} Its severity, its title and its page, or its package when it has no title.
 * @example
 * describeAdvisory({ module_name: 'ws', severity: 'high', title: 'DoS in ws', url: 'https://x' });
 * // 'high: DoS in ws (https://x)'
 */
export const describeAdvisory = ({ module_name: moduleName, severity, title, url } = {}) => {
  const label = title || moduleName || 'unnamed advisory';
  const withSeverity = severity ? `${severity}: ${label}` : label;

  return url ? `${withSeverity} (${url})` : withSeverity;
};

/**
 * @typedef {Object} FormatCountParams
 * @property {number} count - How many there are.
 * @property {string} one - The noun for one of them, such as `path`.
 * @property {string} many - The noun for any other count, such as `paths`.
 */

/**
 * Writes a count with its noun, singular for exactly one.
 *
 * @param {FormatCountParams} params
 * @returns {string} The count and its noun.
 * @example
 * formatCount({ count: 1, one: 'advisory', many: 'advisories' }); // '1 advisory'
 * formatCount({ count: 0, one: 'advisory', many: 'advisories' }); // '0 advisories'
 */
export const formatCount = ({ count, one, many }) => `${count} ${count === 1 ? one : many}`;

/**
 * Writes the line of a path that fails the check.
 *
 * @param {AuditPath} auditPath - The path and its advisory.
 * @returns {string} `FAIL`, the path, then the advisory.
 * @example
 * formatFailure({ path: '.>ws', advisory: { severity: 'high', title: 'DoS in ws' } });
 * // 'FAIL  .>ws: high: DoS in ws'
 */
export const formatFailure = ({ path: auditPath, advisory }) => (
  `FAIL  ${auditPath}: ${describeAdvisory(advisory)}`
);
