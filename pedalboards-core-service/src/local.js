// Entry of the local API, run by `pnpm start:local` on the local D1 and the R2 that wrangler
// simulates. It serves the admin routes with a fixed identity, since no Access stands in front of
// it; the deployed Worker (src/index.js) never imports this file.
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';

import { WORKER_SERVER_PORT } from './constants.js';
import { createLocalApp } from './local-app.js';

createLocalApp({ db: env.DB, images: env.IMAGES, publicOrigin: env.PUBLIC_ORIGIN }).listen(WORKER_SERVER_PORT);

export default httpServerHandler({ port: WORKER_SERVER_PORT });
