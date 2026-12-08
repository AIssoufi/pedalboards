// Constants of the audit check: the only project of the workspace whose dependencies may hold a
// known vulnerability, and how `pnpm audit --json` writes the paths to a vulnerable package

/**
 * Folder of the project whose paths may hold a vulnerable package: the CMS, whose tree brought the
 * last advisories (#113, #128). A path from any other project, or from the root, fails the check.
 */
export const ALLOWED_PROJECT = 'pedalboards-cms';

/**
 * Separator of the steps of a path, from the project to the vulnerable package:
 * `pedalboards-cms>vite>esbuild`. The first step is the folder of the project, `.` for the root
 * and `__` in place of each `/` of a nested folder.
 */
export const PATH_SEPARATOR = '>';

/** Longest part of an unreadable report that a failure quotes, in characters. */
export const ERROR_EXCERPT_LENGTH_CHARS = 200;
