// Entry of the deployed Worker: the admin routes behind Cloudflare Access, the read routes and the
// images. The settings of Access and the public origin come from the variables of wrangler.jsonc.
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';

import { WORKER_SERVER_PORT } from './constants.js';
import { createWorkerApp } from './worker-app.js';

createWorkerApp({
	db: env.DB,
	images: env.IMAGES,
	access: { teamDomain: env.ACCESS_TEAM_DOMAIN, audience: env.ACCESS_AUDIENCE },
	publicOrigin: env.PUBLIC_ORIGIN
}).listen(WORKER_SERVER_PORT);

export default httpServerHandler({ port: WORKER_SERVER_PORT });
