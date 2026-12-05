// Fails when the stylesheets of the production build of the admin hold what its Content Security
// Policy refuses, or when its headers file lacks a header that Cloudflare Pages must send. Run
// `pnpm build` first. It reads the files as the check of the site does, with its helpers.
import { readdir, readFile } from 'node:fs/promises';

import {
  findMarkers,
  findMissingHeaders,
  parseHeadersRules
} from 'pedalboards-frontend/scripts/utils.mjs';

import {
  BUILD_ASSETS_URL,
  BUILD_HEADERS_URL,
  CSP_REFUSED_STYLE_MARKERS,
  REQUIRED_HEADERS,
  STYLE_EXTENSION
} from './constants.mjs';

/**
 * Reads a file of the build, or gives null when it is missing.
 *
 * @param {URL} url - Address of the file.
 * @returns {Promise<string | null>} Its text, or null.
 */
const readBuildFile = url => readFile(url, 'utf8').catch(error => {
  if (error.code === 'ENOENT') {
    return null;
  }
  throw error;
});

// An empty list when the build folder is missing, so that the message below tells what to run
const entries = await readdir(BUILD_ASSETS_URL).catch(error => {
  if (error.code === 'ENOENT') {
    return [];
  }
  throw error;
});
const styleNames = entries.filter(name => name.endsWith(STYLE_EXTENSION));

if (!styleNames.length) {
  console.error(`No stylesheet in ${BUILD_ASSETS_URL.pathname}: run \`pnpm build\` first`);
  process.exit(1);
}

const styles = await Promise.all(styleNames.map(async name => ({
  name,
  contents: await readFile(new URL(name, BUILD_ASSETS_URL), 'utf8')
})));
const refusedInStyles = findMarkers({ files: styles, markers: CSP_REFUSED_STYLE_MARKERS });

if (refusedInStyles.length) {
  refusedInStyles.forEach(({ file, marker }) => {
    console.error(`${file} holds ${marker}, which the Content Security Policy refuses`);
  });
  process.exit(1);
}
console.log(
  `Stylesheets checked: ${styleNames.length}. None holds: ${CSP_REFUSED_STYLE_MARKERS.join(', ')}`
);

const headersFile = await readBuildFile(BUILD_HEADERS_URL);

if (headersFile === null) {
  console.error(`No ${BUILD_HEADERS_URL.pathname}: add public/_headers, then run \`pnpm build\``);
  process.exit(1);
}

const missingHeaders = findMissingHeaders({
  rules: parseHeadersRules(headersFile),
  required: REQUIRED_HEADERS
});

if (missingHeaders.length) {
  missingHeaders.forEach(({ pattern, header }) => {
    console.error(`_headers sets no ${header} on ${pattern}`);
  });
  process.exit(1);
}
console.log(`Headers checked: ${REQUIRED_HEADERS.map(({ pattern }) => pattern).join(', ')}`);
