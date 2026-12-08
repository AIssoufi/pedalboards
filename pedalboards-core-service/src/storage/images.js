// Images of the plugins, in the R2 bucket `pedalboards-images` of the deployed Worker, and in the
// one that wrangler simulates on disk for the local entry (src/local.js). The pictures of the
// proposals of the members sit beside them, under a prefix that no public route serves. An image
// that the admin uploads keeps its resized copies under its own key: `plugins/<id>/copies/200`
// (decision 0021).
import {
	DELETED_IMAGE_KEY_PREFIX, IMAGE_COPY_PATH, IMAGE_COPY_SLOTS, PLUGIN_IMAGE_KEY_PREFIX, PLUGIN_IMAGE_ROUTE,
	SUBMISSION_IMAGE_KEY_PREFIX
} from '../constants.js';

/**
 * Gives the key of the image of a plugin in the bucket: one image per plugin.
 *
 * @param {string} id - Id of the plugin.
 * @returns {string} The key, such as `plugins/mda-overdrive`.
 */
export const toImageKey = id => `${PLUGIN_IMAGE_KEY_PREFIX}${id}`;

/**
 * Gives the key of the image of a deleted plugin, which the lifecycle rule of the bucket removes
 * after 7 days.
 *
 * @param {string} id - Id of the plugin.
 * @returns {string} The key, such as `deleted/mda-overdrive`.
 */
export const toDeletedImageKey = id => `${DELETED_IMAGE_KEY_PREFIX}${id}`;

/**
 * Gives the address that serves the image of a plugin. Its version changes with each upload, so a
 * browser never shows a former image from its cache.
 *
 * @param {Object} params
 * @param {string} params.origin - Origin of the API, such as `http://localhost:8080`.
 * @param {string} params.id - Id of the plugin.
 * @param {number} params.version - Version of the image, such as the time of its upload.
 * @returns {string} The address, such as `http://localhost:8080/api/images/mda-overdrive?v=1`.
 */
export const toImageUrl = ({ origin, id, version }) => `${origin}/api${PLUGIN_IMAGE_ROUTE}/${encodeURIComponent(id)}?v=${version}`;

/**
 * Gives the key of the copy of one slot of an image, under the key of the image.
 *
 * @param {Object} params
 * @param {string} params.imageKey - Key of the image, from toImageKey or toDeletedImageKey.
 * @param {number} params.slot - Slot of the copy, one of IMAGE_COPY_SLOTS.
 * @returns {string} The key, such as `plugins/mda-overdrive/copies/200`.
 */
export const toImageCopyKey = ({ imageKey, slot }) => `${imageKey}${IMAGE_COPY_PATH}/${slot}`;

/**
 * Gives the address that serves the copy of one slot of the image of a plugin, with the version
 * of the image.
 *
 * @param {Object} params
 * @param {string} params.origin - Origin of the API, such as `http://localhost:8080`.
 * @param {string} params.id - Id of the plugin.
 * @param {number} params.slot - Slot of the copy, one of IMAGE_COPY_SLOTS.
 * @param {number} params.version - Version of the image, such as the time of its upload.
 * @returns {string} The address, such as
 *   `http://localhost:8080/api/images/mda-overdrive/copies/200?v=1`.
 */
export const toImageCopyUrl = ({ origin, id, slot, version }) => (
	`${origin}/api${PLUGIN_IMAGE_ROUTE}/${encodeURIComponent(id)}${IMAGE_COPY_PATH}/${slot}?v=${version}`
);

/**
 * Gives the addresses of a new image of a plugin and of its copies, under one version.
 *
 * @param {Object} params
 * @param {string} params.origin - Origin of the addresses, the one of the public site.
 * @param {string} params.id - Id of the plugin.
 * @param {Array<{ slot: number, width: number }>} params.copies - Copies of the image.
 * @param {number} [params.version] - Version of the image, the time of the upload by default.
 * @returns {{ screenshotUrl: string, screenshotCopies: Array<{ url: string, width: number }> }}
 *   The columns of the plugin that hold them.
 * @example
 * toUploadedImageColumns({ origin: 'http://localhost:8080', id: 'gate', copies: [{ slot: 200, width: 150 }], version: 1 });
 * // { screenshotUrl: 'http://localhost:8080/api/images/gate?v=1',
 * //   screenshotCopies: [{ url: 'http://localhost:8080/api/images/gate/copies/200?v=1', width: 150 }] }
 */
export const toUploadedImageColumns = ({ origin, id, copies, version = Date.now() }) => ({
	screenshotUrl: toImageUrl({ origin, id, version }),
	screenshotCopies: copies.map(({ slot, width }) => ({ url: toImageCopyUrl({ origin, id, slot, version }), width }))
});

/**
 * Saves the image of a plugin, in place of its former one.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.id - Id of the plugin.
 * @param {File} params.image - Uploaded image, whose type the bucket keeps to serve it.
 * @returns {Promise<void>}
 */
export const savePluginImage = async ({ images, id, image }) => {
	await images.put(toImageKey(id), await image.arrayBuffer(), { httpMetadata: { contentType: image.type } });
};

/**
 * Reads the image of a plugin.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.id - Id of the plugin.
 * @returns {Promise<R2ObjectBody | null>} The image, or null when the plugin has none.
 */
export const findPluginImage = ({ images, id }) => images.get(toImageKey(id));

/**
 * Saves the copies of the image of a plugin, and deletes those of its former image that the new
 * one has not: an image sent without copies leaves none.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.id - Id of the plugin.
 * @param {import('../utils/image-copies.js').ImageCopy[]} params.copies - Copies of the new image.
 * @returns {Promise<void>} Resolves once every slot holds its new copy, or none.
 */
export const savePluginImageCopies = async ({ images, id, copies }) => {
	const imageKey = toImageKey(id);
	const isUnusedSlot = slot => !copies.some(copy => copy.slot === slot);
	const unusedKeys = IMAGE_COPY_SLOTS.filter(isUnusedSlot).map(slot => toImageCopyKey({ imageKey, slot }));
	await Promise.all(copies.map(async ({ slot, file }) => images.put(
		toImageCopyKey({ imageKey, slot }),
		await file.arrayBuffer(),
		{ httpMetadata: { contentType: file.type } }
	)));
	if (unusedKeys.length) {
		await images.delete(unusedKeys);
	}
};

/**
 * Reads the copies of the image of a plugin, before new ones replace them, and gives what puts
 * them back: each slot gets its former copy again, or none.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.id - Id of the plugin.
 * @returns {Promise<() => Promise<void>>} The function that puts the former copies back.
 */
export const keepPluginImageCopies = async ({ images, id }) => {
	const imageKey = toImageKey(id);
	const formerCopies = await Promise.all(IMAGE_COPY_SLOTS.map(async (slot) => {
		const key = toImageCopyKey({ imageKey, slot });
		const copy = await images.get(key);
		return { key, bytes: copy && await copy.arrayBuffer(), httpMetadata: copy?.httpMetadata };
	}));
	return async () => {
		await Promise.all(formerCopies.map(({ key, bytes, httpMetadata }) => (
			bytes ? images.put(key, bytes, { httpMetadata }) : images.delete(key)
		)));
	};
};

/**
 * Reads the copy of one slot of the image of a plugin.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.id - Id of the plugin.
 * @param {number} params.slot - Slot of the copy, one of IMAGE_COPY_SLOTS.
 * @returns {Promise<R2ObjectBody | null>} The copy, or null when the image has none of this slot.
 */
export const findPluginImageCopy = ({ images, id, slot }) => images.get(toImageCopyKey({ imageKey: toImageKey(id), slot }));

/**
 * Deletes the image of a plugin, if it has one.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.id - Id of the plugin.
 * @returns {Promise<void>}
 */
export const deletePluginImage = ({ images, id }) => images.delete(toImageKey(id));

/**
 * Moves an object of the bucket to another key, with its type: R2 cannot rename a key, so it is
 * copied, then deleted. A missing object moves nothing.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.from - Key of the object.
 * @param {string} params.to - Its new key.
 * @returns {Promise<void>} Resolves once it is moved.
 */
const moveImage = async ({ images, from, to }) => {
	const image = await images.get(from);
	if (!image) {
		return;
	}
	await images.put(to, await image.arrayBuffer(), { httpMetadata: image.httpMetadata });
	await images.delete(from);
};

/**
 * Sets the image of a deleted plugin aside, under `deleted/`, with its type and its copies, so
 * that a restore of the database within 7 days finds them again. A plugin without an image sets
 * nothing aside.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.id - Id of the deleted plugin.
 * @returns {Promise<void>}
 */
export const setPluginImageAside = async ({ images, id }) => {
	const imageKey = toImageKey(id);
	const deletedKey = toDeletedImageKey(id);
	await Promise.all(IMAGE_COPY_SLOTS.map(slot => moveImage({
		images,
		from: toImageCopyKey({ imageKey, slot }),
		to: toImageCopyKey({ imageKey: deletedKey, slot })
	})));
	await moveImage({ images, from: imageKey, to: deletedKey });
};

/**
 * Gives the key of the picture of a proposal in the bucket: one picture per proposal, which only
 * its author and the owner may read.
 *
 * @param {string} id - Id of the proposal.
 * @returns {string} The key, such as `submissions/4b0c…`.
 */
export const toSubmissionImageKey = id => `${SUBMISSION_IMAGE_KEY_PREFIX}${id}`;

/**
 * Saves the picture of a proposal, in place of its former one.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {string} params.key - Key of the picture, from toSubmissionImageKey.
 * @param {File} params.image - Uploaded picture, whose type the bucket keeps to serve it.
 * @returns {Promise<void>} Resolves once the picture is saved.
 */
export const saveSubmissionImage = async ({ images, key, image }) => {
	await images.put(key, await image.arrayBuffer(), { httpMetadata: { contentType: image.type } });
};

/**
 * Deletes pictures of proposals.
 *
 * @param {Object} params
 * @param {R2Bucket} params.images - Bucket of the images.
 * @param {Array<string | null>} params.keys - Their keys; null stands for a proposal without picture.
 * @returns {Promise<void>} Resolves once they are deleted, at once when there is none.
 */
export const deleteSubmissionImages = async ({ images, keys }) => {
	const givenKeys = keys.filter(Boolean);
	if (givenKeys.length) {
		await images.delete(givenKeys);
	}
};
