// Entry of the local API, run by `pnpm start:local` on the local D1 and the R2 that wrangler
// simulates. It has no sign-in: a fixed member of the role that `LOCAL_ROLE` names, the owner by
// default, calls the admin and account routes. The deployed Worker (src/index.js) never imports
// this file.
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';

import { WORKER_SERVER_PORT } from './constants.js';
import { createLocalApp } from './local-app.js';

createLocalApp({ db: env.DB, images: env.IMAGES, publicOrigin: env.PUBLIC_ORIGIN, role: env.LOCAL_ROLE })
	.listen(WORKER_SERVER_PORT);

export default httpServerHandler({ port: WORKER_SERVER_PORT });
