// Serves the plugin images that the admin uploads, a public read route of both entries.
import { Buffer } from 'node:buffer';

import { Router } from 'express';

import {
	IMAGE_COPY_PATH, IMAGE_COPY_SLOTS, MESSAGES, PLUGIN_IMAGE_ROUTE, READ_CACHE_CONTROL
} from '../constants.js';
import { findPluginImage, findPluginImageCopy } from '../storage/images.js';

/** Type of an image whose type the bucket did not keep */
const UNKNOWN_IMAGE_TYPE = 'application/octet-stream';

/** Slot of each copy, by the text that its address gives: `'200'` for 200 */
const SLOTS_BY_TEXT = new Map(IMAGE_COPY_SLOTS.map(slot => [String(slot), slot]));

/**
 * Sends an image of the bucket, or a 404 when it is missing.
 *
 * @param {Object} params
 * @param {import('express').Response} params.res - Response of the route.
 * @param {R2ObjectBody | null} params.image - The image.
 * @returns {Promise<void>} Resolves once it is sent.
 */
const sendImage = async ({ res, image }) => {
	if (!image) {
		res.status(404).json({ msg: MESSAGES.imageNotFound });
		return;
	}
	// nosniff: the browser keeps the stored type and never runs an upload as a page. A picture is
	// cached as the catalogue is, so that a new one shows within a minute
	res.set({
		'Content-Type': image.httpMetadata?.contentType ?? UNKNOWN_IMAGE_TYPE,
		'X-Content-Type-Options': 'nosniff',
		'Cache-Control': READ_CACHE_CONTROL
	});
	res.send(Buffer.from(await image.arrayBuffer()));
};

/**
 * Builds the router that serves the plugin images: `GET /api/images/:id`, and the resized copies
 * that the admin made of each, `GET /api/images/:id/copies/:slot` (decision 0021).
 *
 * @param {R2Bucket} images - Bucket of the images.
 * @returns {import('express').Router} The router, to mount on `/api`.
 */
export const createImageRouter = images => {
	const router = Router();

	router.get(`${PLUGIN_IMAGE_ROUTE}/:id`, async (req, res) => {
		await sendImage({ res, image: await findPluginImage({ images, id: req.params.id }) });
	});

	router.get(`${PLUGIN_IMAGE_ROUTE}/:id${IMAGE_COPY_PATH}/:slot`, async (req, res) => {
		const slot = SLOTS_BY_TEXT.get(req.params.slot);
		const image = slot ? await findPluginImageCopy({ images, id: req.params.id, slot }) : null;
		await sendImage({ res, image });
	});

	return router;
};
