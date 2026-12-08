// Routes of the admin, on D1 with the images in R2: who the owner is, the create, update and
// delete of a plugin, the review of the proposals and the members (#298). Every one of them sits
// behind the checks that the entry gives: the origin, the session and the owner role in the
// deployed Worker (decision 0017), a fixed member in the local entry.
import { Router } from 'express';

import { ADMIN_ROUTE, MESSAGES } from '../constants.js';
import { deletePlugin, insertPlugin, updatePlugin } from '../db/plugin-writes.js';
import { findPluginById } from '../db/plugins.js';
import { createNotifier } from '../email.js';
import { ConflictError, InvalidInputError } from '../errors.js';
import {
	savePluginImage, savePluginImageCopies, setPluginImageAside, toImageCopyUrl, toImageUrl
} from '../storage/images.js';
import { readImageCopies } from '../utils/image-copies.js';
import { parseMultipartForm } from '../utils/multipart.js';
import { readPluginChanges, readPluginForm, readPluginImage } from '../utils/plugin-form.js';
import { createHiddenBoardsRouter } from './hidden-boards.js';
import { createMembersRouter } from './members.js';
import { createReviewRouter } from './review.js';

/**
 * Reads the image of a plugin form and its resized copies.
 *
 * @param {Record<string, unknown>} files - Files of the form, by name.
 * @returns {Promise<{ image: File | null, copies: import('../utils/image-copies.js').ImageCopy[] }>}
 *   The image, null when the form has none, and its copies.
 * @throws {InvalidInputError} When the image or a copy is refused.
 */
const readUploadedImage = async (files) => {
	const image = readPluginImage(files.image);
	return { image, copies: await readImageCopies({ files, image }) };
};

/**
 * Gives the addresses of an image uploaded for a plugin and of its copies, under one version.
 *
 * @param {Object} params
 * @param {string} params.origin - Origin of the addresses, the one of the public site.
 * @param {string} params.id - Id of the plugin.
 * @param {import('../utils/image-copies.js').ImageCopy[]} params.copies - Copies of the image.
 * @param {number} [params.version] - Version of the image, the time of the upload by default.
 * @returns {{ screenshotUrl: string, screenshotCopies: Array<{ url: string, width: number }> }}
 *   The columns of the plugin that hold them.
 */
const toUploadedImageColumns = ({ origin, id, copies, version = Date.now() }) => ({
	screenshotUrl: toImageUrl({ origin, id, version }),
	screenshotCopies: copies.map(({ slot, width }) => ({ url: toImageCopyUrl({ origin, id, slot, version }), width }))
});

/**
 * Builds the router of the admin routes, under `/api/admin`:
 * - `GET /me`: the signed-in owner;
 * - `POST /plugins`: creates a plugin from a multipart form, with an optional `image` file and its
 *   resized copies, `imageCopy200` and `imageCopy400`;
 * - `PUT /plugins/:id`: changes the fields that the form gives, and the image and its copies when
 *   it has one;
 * - `DELETE /plugins/:id`: deletes a plugin, and sets its image aside for the restore window;
 * - `/submissions`: the review of the proposals (routes/review.js);
 * - `/members`: the members (routes/members.js);
 * - `/boards`: the public pedalboards that the owner hides (routes/hidden-boards.js).
 *
 * The checks run first, on every path under `/admin`, the unknown ones included, so a request of
 * anyone but the owner learns nothing of the routes.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {R2Bucket} params.images - Bucket of the plugin images.
 * @param {import('express').RequestHandler[]} params.checkOwner - Checks of the owner, in order: each
 *   one answers 401 or 403, or goes on; the last one sets `res.locals.member`.
 * @param {string} params.publicOrigin - Origin of the image addresses, the one of the public site.
 * @param {string} [params.siteOrigin] - Origin of the site in the emails; the public origin by default.
 * @param {string} [params.adminOrigin] - Origin of the admin in the emails.
 * @param {import('../email.js').Notify} [params.notify] - Sender of the emails of the review, of
 *   the roles and of the hidden boards; none by default.
 * @returns {import('express').Router} The router, to mount on `/api`.
 */
export const createAdminRouter = ({
	db, images, checkOwner, publicOrigin, siteOrigin = publicOrigin, adminOrigin, notify = createNotifier()
}) => {
	const router = Router();
	const saveUploadedImage = async ({ id, image, copies }) => {
		await savePluginImage({ images, id, image });
		await savePluginImageCopies({ images, id, copies });
	};

	router.use(ADMIN_ROUTE, checkOwner);
	router.use(
		createReviewRouter({
			db, images, publicOrigin, siteOrigin, adminOrigin, notify
		}),
		createMembersRouter({ db, adminOrigin, siteOrigin, notify }),
		createHiddenBoardsRouter({ db, siteOrigin, notify })
	);

	router.get(`${ADMIN_ROUTE}/me`, (req, res) => {
		res.json({ msg: MESSAGES.ownerFound, data: res.locals.member });
	});

	router.post(`${ADMIN_ROUTE}/plugins`, parseMultipartForm, async (req, res) => {
		const plugin = readPluginForm(req.body);
		const { image, copies } = await readUploadedImage(req.files);
		const imageColumns = image ? toUploadedImageColumns({ origin: publicOrigin, id: plugin.id, copies }) : {};
		const isCreated = await insertPlugin({ db, plugin: { ...plugin, ...imageColumns } });
		if (!isCreated) {
			throw new ConflictError(`The id ${plugin.id} is taken`);
		}
		if (image) {
			await saveUploadedImage({ id: plugin.id, image, copies });
		}
		res.status(201).json({ msg: MESSAGES.pluginCreated, data: await findPluginById({ db, id: plugin.id }) });
	});

	router.put(`${ADMIN_ROUTE}/plugins/:id`, parseMultipartForm, async (req, res) => {
		const { id } = req.params;
		const { image, copies } = await readUploadedImage(req.files);
		const changes = {
			...readPluginChanges(req.body),
			...(image ? toUploadedImageColumns({ origin: publicOrigin, id, copies }) : {})
		};
		const hasChanges = Object.keys(changes).length > 0;
		if (!hasChanges) {
			throw new InvalidInputError('Nothing to update');
		}
		const isUpdated = await updatePlugin({ db, id, changes });
		if (!isUpdated) {
			res.status(404).json({ msg: MESSAGES.pluginNotFound });
			return;
		}
		if (image) {
			await saveUploadedImage({ id, image, copies });
		}
		res.json({ msg: MESSAGES.pluginUpdated, data: await findPluginById({ db, id }) });
	});

	// The image of the deleted plugin moves aside rather than leaving: restoring the database
	// within 7 days brings the plugin back with its image (decision 0014)
	router.delete(`${ADMIN_ROUTE}/plugins/:id`, async (req, res) => {
		const { id } = req.params;
		const deletedCount = await deletePlugin({ db, id });
		if (deletedCount === 0) {
			res.status(404).json({ msg: MESSAGES.pluginNotFound });
			return;
		}
		await setPluginImageAside({ images, id });
		res.json({ msg: MESSAGES.pluginDeleted });
	});

	return router;
};
