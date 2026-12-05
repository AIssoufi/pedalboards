// Entry of the deployed Worker: the sign-in and the account of the members, the admin routes behind
// Cloudflare Access, the read routes and the images. The settings come from the variables of
// wrangler.jsonc and from the secrets of the Worker, which the owner sets with `wrangler secret put`.
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';

import { WORKER_SERVER_PORT } from './constants.js';
import { createWorkerApp, toAuthSettings } from './worker-app.js';

createWorkerApp({
	db: env.DB,
	images: env.IMAGES,
	access: { teamDomain: env.ACCESS_TEAM_DOMAIN, audience: env.ACCESS_AUDIENCE },
	authSettings: toAuthSettings(env)
}).listen(WORKER_SERVER_PORT);

export default httpServerHandler({ port: WORKER_SERVER_PORT });
