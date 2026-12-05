// Fails when the bundle of the deployed Worker holds code of the local entry, whose fixed identity
// opens the admin routes, or lacks the identity check of Cloudflare Access, which guards them, or
// the session and origin checks of the account routes. Run `pnpm build` first.
import { readFile } from 'node:fs/promises';

import { ACCESS_CHECK_MARKERS, ACCOUNT_CHECK_MARKERS, LOCAL_ONLY_MARKERS, WORKER_BUNDLE_URL } from './constants.js';

const bundle = await readFile(WORKER_BUNDLE_URL, 'utf8');
const localMarkers = LOCAL_ONLY_MARKERS.filter(marker => bundle.includes(marker));
const missingAccessMarkers = ACCESS_CHECK_MARKERS.filter(marker => !bundle.includes(marker));
const missingAccountMarkers = ACCOUNT_CHECK_MARKERS.filter(marker => !bundle.includes(marker));

if (localMarkers.length) {
	console.error(`The Worker bundle holds code of the local entry: ${localMarkers.join(', ')}`);
}
if (missingAccessMarkers.length) {
	console.error(`The Worker bundle lacks the identity check of Cloudflare Access: ${missingAccessMarkers.join(', ')}`);
}
if (missingAccountMarkers.length) {
	console.error(`The Worker bundle lacks the checks of the account routes: ${missingAccountMarkers.join(', ')}`);
}
if (localMarkers.length || missingAccessMarkers.length || missingAccountMarkers.length) {
	process.exit(1);
}
const heldMarkers = [...ACCESS_CHECK_MARKERS, ...ACCOUNT_CHECK_MARKERS];
console.log(`The Worker bundle holds the checks (${heldMarkers.join(', ')}) and none of: ${LOCAL_ONLY_MARKERS.join(', ')}`);
