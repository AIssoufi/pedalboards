// Fails when the bundle of the deployed Worker holds code of the local entry, whose fixed member
// opens the admin and account routes, or lacks the role check, which keeps the admin routes to the
// owner, or the session and origin checks of the account and admin routes. Run `pnpm build` first.
import { readFile } from 'node:fs/promises';

import { ACCOUNT_CHECK_MARKERS, LOCAL_ONLY_MARKERS, ROLE_CHECK_MARKERS, WORKER_BUNDLE_URL } from './constants.js';

const bundle = await readFile(WORKER_BUNDLE_URL, 'utf8');
const localMarkers = LOCAL_ONLY_MARKERS.filter(marker => bundle.includes(marker));
const missingRoleMarkers = ROLE_CHECK_MARKERS.filter(marker => !bundle.includes(marker));
const missingAccountMarkers = ACCOUNT_CHECK_MARKERS.filter(marker => !bundle.includes(marker));

if (localMarkers.length) {
	console.error(`The Worker bundle holds code of the local entry: ${localMarkers.join(', ')}`);
}
if (missingRoleMarkers.length) {
	console.error(`The Worker bundle lacks the role check of the admin routes: ${missingRoleMarkers.join(', ')}`);
}
if (missingAccountMarkers.length) {
	console.error(`The Worker bundle lacks the checks of the account routes: ${missingAccountMarkers.join(', ')}`);
}
if (localMarkers.length || missingRoleMarkers.length || missingAccountMarkers.length) {
	process.exit(1);
}
const heldMarkers = [...ROLE_CHECK_MARKERS, ...ACCOUNT_CHECK_MARKERS];
console.log(`The Worker bundle holds the checks (${heldMarkers.join(', ')}) and none of: ${LOCAL_ONLY_MARKERS.join(', ')}`);
