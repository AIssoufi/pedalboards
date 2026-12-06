// Entry of the deployed Worker: the sign-in and the account of the members, the admin routes behind
// Cloudflare Access, the read routes and the images, and the daily purge of the sign-in data. The
// settings come from the variables of wrangler.jsonc and from the secrets of the Worker, which the
// owner sets with `wrangler secret put`.
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';

import { isBoardPagePath, serveBoardPage } from './board-page.js';
import { WORKER_SERVER_PORT } from './constants.js';
import { purgeExpiredSignInData } from './db/purge.js';
import { createWorkerApp, toAuthSettings } from './worker-app.js';

createWorkerApp({
	db: env.DB,
	images: env.IMAGES,
	access: { teamDomain: env.ACCESS_TEAM_DOMAIN, audience: env.ACCESS_AUDIENCE },
	authSettings: toAuthSettings(env)
}).listen(WORKER_SERVER_PORT);

const httpHandler = httpServerHandler({ port: WORKER_SERVER_PORT });

export default {
	/**
	 * Serves the pages of the public pedalboards with their Open Graph tags (decision 0018), and
	 * hands every other request to the Express app.
	 *
	 * @param {Request} request - Request of a visitor.
	 * @param {Object} workerEnv - Bindings of the Worker.
	 * @param {ExecutionContext} context - Context of the request.
	 * @returns {Promise<Response>} The answer of the app.
	 */
	fetch: (request, workerEnv, context) => (isBoardPagePath(new URL(request.url).pathname)
		? serveBoardPage({ request, db: env.DB })
		: httpHandler.fetch(request, workerEnv, context)),

	/**
	 * Runs the daily Cron Trigger of wrangler.jsonc: deletes the sign-in data that no longer serves,
	 * then logs how many rows went from each table, which holds no personal data.
	 *
	 * @param {ScheduledController} controller - The trigger, with its scheduled time.
	 * @returns {Promise<void>} Settles once the purge is done; rejects when D1 fails, which the
	 *   logs of the Worker show.
	 */
	scheduled: async controller => {
		const counts = await purgeExpiredSignInData({ db: env.DB, now: controller.scheduledTime });
		console.log('Purged the expired sign-in data', counts);
	}
};
