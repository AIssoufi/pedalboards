import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it } from 'vitest';

import {
	deletePluginImage,
	deleteSubmissionImages,
	findPluginImage,
	savePluginImage,
	saveSubmissionImage,
	setPluginImageAside,
	toDeletedImageKey,
	toImageKey,
	toImageUrl,
	toSubmissionImageKey
} from './images.js';

const { IMAGES: images } = env;

const ID = 'image-plugin';
const PNG_BYTES = new Uint8Array([137, 80, 78, 71]);
const JPEG_BYTES = new Uint8Array([255, 216, 255]);
const PNG = new File([PNG_BYTES], 'screenshot.png', { type: 'image/png' });
const JPEG = new File([JPEG_BYTES], 'screenshot.jpg', { type: 'image/jpeg' });

// Keys of the pictures of two proposals
const SUBMISSION_KEYS = [toSubmissionImageKey('proposal-1'), toSubmissionImageKey('proposal-2')];

afterEach(async () => {
	await images.delete([toImageKey(ID), toDeletedImageKey(ID), ...SUBMISSION_KEYS]);
});

describe('toImageKey', () => {
	it('prefixes the id of the plugin', () => {
		expect(toImageKey('mda-overdrive')).toBe('plugins/mda-overdrive');
	});
});

describe('toDeletedImageKey', () => {
	it('puts the id of the plugin under deleted/', () => {
		expect(toDeletedImageKey('mda-overdrive')).toBe('deleted/mda-overdrive');
	});
});

describe('setPluginImageAside', () => {
	it('moves the image under deleted/, with its type', async () => {
		await savePluginImage({ images, id: ID, image: PNG });

		await setPluginImageAside({ images, id: ID });

		const setAside = await images.get(toDeletedImageKey(ID));
		expect(await findPluginImage({ images, id: ID })).toBeNull();
		expect(setAside.httpMetadata.contentType).toBe('image/png');
		expect(new Uint8Array(await setAside.arrayBuffer())).toEqual(PNG_BYTES);
	});

	it('replaces an image set aside earlier for the same id', async () => {
		await savePluginImage({ images, id: ID, image: PNG });
		await setPluginImageAside({ images, id: ID });
		await savePluginImage({ images, id: ID, image: JPEG });

		await setPluginImageAside({ images, id: ID });

		const setAside = await images.get(toDeletedImageKey(ID));
		expect(setAside.httpMetadata.contentType).toBe('image/jpeg');
	});

	it('sets nothing aside for a plugin without an image', async () => {
		await setPluginImageAside({ images, id: ID });

		expect(await images.head(toDeletedImageKey(ID))).toBeNull();
	});
});

describe('toImageUrl', () => {
	it('gives the image route of the API with the version', () => {
		expect(toImageUrl({ origin: 'http://localhost:8080', id: 'mda-overdrive', version: 1 }))
			.toBe('http://localhost:8080/api/images/mda-overdrive?v=1');
	});

	it('encodes an id that is not URL-safe', () => {
		expect(toImageUrl({ origin: 'http://localhost:8080', id: 'a/b?c', version: 2 }))
			.toBe('http://localhost:8080/api/images/a%2Fb%3Fc?v=2');
	});
});

describe('savePluginImage', () => {
	it('saves the bytes and the type of the image', async () => {
		await savePluginImage({ images, id: ID, image: PNG });

		const saved = await findPluginImage({ images, id: ID });
		expect(saved.httpMetadata.contentType).toBe('image/png');
		expect(new Uint8Array(await saved.arrayBuffer())).toEqual(PNG_BYTES);
	});

	it('replaces the former image of the plugin', async () => {
		await savePluginImage({ images, id: ID, image: PNG });
		await savePluginImage({ images, id: ID, image: JPEG });

		const saved = await findPluginImage({ images, id: ID });
		expect(saved.httpMetadata.contentType).toBe('image/jpeg');
		expect(saved.size).toBe(JPEG_BYTES.byteLength);
	});
});

describe('findPluginImage', () => {
	it('gives null when the plugin has no image', async () => {
		expect(await findPluginImage({ images, id: 'unknown' })).toBeNull();
	});
});

describe('deletePluginImage', () => {
	it('deletes the image of the plugin', async () => {
		await savePluginImage({ images, id: ID, image: PNG });

		await deletePluginImage({ images, id: ID });

		expect(await findPluginImage({ images, id: ID })).toBeNull();
	});

	it('does nothing when the plugin has no image', async () => {
		await expect(deletePluginImage({ images, id: 'unknown' })).resolves.toBeUndefined();
	});
});

describe('toSubmissionImageKey', () => {
	it('puts the id of the proposal under submissions/, apart from the public images', () => {
		expect(toSubmissionImageKey('4b0c')).toBe('submissions/4b0c');
		expect(toSubmissionImageKey('4b0c')).not.toBe(toImageKey('4b0c'));
	});
});

describe('saveSubmissionImage', () => {
	it('keeps the picture of a proposal with its type, and replaces it', async () => {
		const [key] = SUBMISSION_KEYS;
		await saveSubmissionImage({ images, key, image: PNG });
		await saveSubmissionImage({ images, key, image: JPEG });

		const stored = await images.get(key);

		expect(stored.httpMetadata.contentType).toBe('image/jpeg');
		expect(new Uint8Array(await stored.arrayBuffer())).toEqual(JPEG_BYTES);
		expect(await findPluginImage({ images, id: 'proposal-1' })).toBeNull();
	});
});

describe('deleteSubmissionImages', () => {
	it('deletes the pictures of proposals, and skips those without one', async () => {
		await Promise.all(SUBMISSION_KEYS.map(key => saveSubmissionImage({ images, key, image: PNG })));

		await deleteSubmissionImages({ images, keys: [SUBMISSION_KEYS[0], null, SUBMISSION_KEYS[1]] });

		expect(await images.head(SUBMISSION_KEYS[0])).toBeNull();
		expect(await images.head(SUBMISSION_KEYS[1])).toBeNull();
	});

	it('does nothing without a key', async () => {
		await expect(deleteSubmissionImages({ images, keys: [null] })).resolves.toBeUndefined();
		await expect(deleteSubmissionImages({ images, keys: [] })).resolves.toBeUndefined();
	});
});
