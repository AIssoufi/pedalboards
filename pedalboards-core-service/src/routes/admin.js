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
	savePluginImage, savePluginImageCopies, setPluginImageAside, toUploadedImageColumns
} from '../storage/images.js';
import { readImageCopies } from '../utils/image-copies.js';
import { readImageSize } from '../utils/image-size.js';
import { parseMultipartForm } from '../utils/multipart.js';
import { readPluginChanges, readPluginForm, readPluginImage } from '../utils/plugin-form.js';
import { createHiddenBoardsRouter } from './hidden-boards.js';
import { createMembersRouter } from './members.js';
import { createReviewRouter } from './review.js';

/**
 * Reads the image of a plugin form, its resized copies and its size.
 *
 * @param {Object} params
 * @param {Record<string, unknown>} params.files - Files of the form, by name.
 * @param {Record<string, unknown>} params.body - Text fields of the form.
 * @returns {Promise<{
 *   image: File | null,
 *   copies: import('../utils/image-copies.js').ImageCopy[],
 *   size: Partial<import('../utils/image-size.js').ImageSize>
 * }>} The image, null when the form has none, its copies and its size.
 * @throws {InvalidInputError} When the image, a copy or the size is refused.
 */
const readUploadedImage = async ({ files, body }) => {
	const image = readPluginImage(files.image);
	const hasImage = Boolean(image);
	return { image, copies: await readImageCopies({ files, hasImage }), size: readImageSize({ body, hasImage }) };
};

/**
 * Gives the columns of a new image of a plugin: its addresses, those of its copies, and its size.
 *
 * @param {Object} params
 * @param {string} params.origin - Origin of the addresses, the one of the public site.
 * @param {string} params.id - Id of the plugin.
 * @param {File | null} params.image - The new image, null when the form has none.
 * @param {import('../utils/image-copies.js').ImageCopy[]} params.copies - Copies of the image.
 * @param {Partial<import('../utils/image-size.js').ImageSize>} params.size - Size of the image.
 * @returns {Record<string, unknown>} The columns, none without a new image.
 */
const toImageColumns = ({ origin, id, image, copies, size }) => (
	image ? { ...toUploadedImageColumns({ origin, id, copies }), ...size } : {}
);

/**
 * Builds the router of the admin routes, under `/api/admin`:
 * - `GET /me`: the signed-in owner;
 * - `POST /plugins`: creates a plugin from a multipart form, with an optional `image` file, its
 *   resized copies, `imageCopy200` and `imageCopy400`, and its size, `imageWidth` and `imageHeight`;
 * - `PUT /plugins/:id`: changes the fields that the form gives, and the image, its copies and its
 *   size when it has one;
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
		const { image, copies, size } = await readUploadedImage({ files: req.files, body: req.body });
		const imageColumns = toImageColumns({ origin: publicOrigin, id: plugin.id, image, copies, size });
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
		const { image, copies, size } = await readUploadedImage({ files: req.files, body: req.body });
		const changes = {
			...readPluginChanges(req.body),
			...toImageColumns({ origin: publicOrigin, id, image, copies, size })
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
