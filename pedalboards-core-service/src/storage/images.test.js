import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it } from 'vitest';

import { toImageCopyFile } from '../../test/images.js';
import {
	deletePluginImage,
	deleteSubmissionImages,
	findPluginImage,
	findPluginImageCopy,
	keepPluginImageCopies,
	savePluginImage,
	savePluginImageCopies,
	saveSubmissionImage,
	setPluginImageAside,
	toDeletedImageKey,
	toImageCopyKey,
	toImageCopyUrl,
	toImageKey,
	toImageUrl,
	toSubmissionImageKey,
	toUploadedImageColumns
} from './images.js';

const { IMAGES: images } = env;

const ID = 'image-plugin';
const PNG_BYTES = new Uint8Array([137, 80, 78, 71]);
const JPEG_BYTES = new Uint8Array([255, 216, 255]);
const PNG = new File([PNG_BYTES], 'screenshot.png', { type: 'image/png' });
const JPEG = new File([JPEG_BYTES], 'screenshot.jpg', { type: 'image/jpeg' });

// Keys of the pictures of two proposals
const SUBMISSION_KEYS = [toSubmissionImageKey('proposal-1'), toSubmissionImageKey('proposal-2')];

// Keys of the copies of the image of the plugin, and of those set aside
const COPY_KEYS = [toImageKey(ID), toDeletedImageKey(ID)]
	.flatMap(imageKey => [200, 400].map(slot => toImageCopyKey({ imageKey, slot })));

// A copy of each slot, as the admin sends them
const SMALL_COPY = { slot: 200, width: 200, file: toImageCopyFile({ width: 200 }) };
const LARGE_COPY = { slot: 400, width: 261, file: toImageCopyFile({ width: 261, size: 80 }) };

afterEach(async () => {
	await images.delete([toImageKey(ID), toDeletedImageKey(ID), ...SUBMISSION_KEYS, ...COPY_KEYS]);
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

	it('moves the copies of the image under deleted/ too, with their type', async () => {
		await savePluginImage({ images, id: ID, image: PNG });
		await savePluginImageCopies({ images, id: ID, copies: [SMALL_COPY, LARGE_COPY] });

		await setPluginImageAside({ images, id: ID });

		const deletedKey = toDeletedImageKey(ID);
		const setAside = await images.get(toImageCopyKey({ imageKey: deletedKey, slot: 400 }));
		expect(await findPluginImageCopy({ images, id: ID, slot: 200 })).toBeNull();
		expect(await findPluginImageCopy({ images, id: ID, slot: 400 })).toBeNull();
		expect(await images.head(toImageCopyKey({ imageKey: deletedKey, slot: 200 }))).not.toBeNull();
		expect(setAside.httpMetadata.contentType).toBe('image/webp');
		expect(setAside.size).toBe(LARGE_COPY.file.size);
	});
});

describe('toImageCopyKey', () => {
	it('puts the copy of a slot under the key of its image', () => {
		expect(toImageCopyKey({ imageKey: 'plugins/mda-overdrive', slot: 200 })).toBe('plugins/mda-overdrive/copies/200');
		expect(toImageCopyKey({ imageKey: 'deleted/mda-overdrive', slot: 400 })).toBe('deleted/mda-overdrive/copies/400');
	});
});

describe('toImageCopyUrl', () => {
	it('gives the route of the copy of a slot, with the version of the image', () => {
		expect(toImageCopyUrl({ origin: 'http://localhost:8080', id: 'mda-overdrive', slot: 200, version: 1 }))
			.toBe('http://localhost:8080/api/images/mda-overdrive/copies/200?v=1');
	});

	it('encodes an id that is not URL-safe', () => {
		expect(toImageCopyUrl({ origin: 'https://pedalboards.issoufi.fr', id: 'a b', slot: 400, version: 2 }))
			.toBe('https://pedalboards.issoufi.fr/api/images/a%20b/copies/400?v=2');
	});
});

describe('savePluginImageCopies', () => {
	it('saves the copy of each slot as WebP', async () => {
		await savePluginImageCopies({ images, id: ID, copies: [SMALL_COPY, LARGE_COPY] });

		const small = await findPluginImageCopy({ images, id: ID, slot: 200 });
		const large = await findPluginImageCopy({ images, id: ID, slot: 400 });
		expect(small.httpMetadata.contentType).toBe('image/webp');
		expect(new Uint8Array(await small.arrayBuffer())).toEqual(new Uint8Array(await SMALL_COPY.file.arrayBuffer()));
		expect(large.size).toBe(LARGE_COPY.file.size);
	});

	it('deletes the copy of a slot that the new image has not', async () => {
		await savePluginImageCopies({ images, id: ID, copies: [SMALL_COPY, LARGE_COPY] });
		const narrowCopy = { slot: 200, width: 150, file: toImageCopyFile({ width: 150, size: 48 }) };

		await savePluginImageCopies({ images, id: ID, copies: [narrowCopy] });

		expect((await findPluginImageCopy({ images, id: ID, slot: 200 })).size).toBe(48);
		expect(await findPluginImageCopy({ images, id: ID, slot: 400 })).toBeNull();
	});

	it('deletes every former copy of an image sent without copies', async () => {
		await savePluginImageCopies({ images, id: ID, copies: [SMALL_COPY, LARGE_COPY] });

		await savePluginImageCopies({ images, id: ID, copies: [] });

		expect(await findPluginImageCopy({ images, id: ID, slot: 200 })).toBeNull();
		expect(await findPluginImageCopy({ images, id: ID, slot: 400 })).toBeNull();
	});

	it('leaves the image itself as it is', async () => {
		await savePluginImage({ images, id: ID, image: PNG });

		await savePluginImageCopies({ images, id: ID, copies: [] });

		expect(await images.head(toImageKey(ID))).not.toBeNull();
	});
});

describe('findPluginImageCopy', () => {
	it('gives null when the image has no copy of the slot', async () => {
		expect(await findPluginImageCopy({ images, id: ID, slot: 200 })).toBeNull();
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

describe('toUploadedImageColumns', () => {
	it('gives the image and each copy one version, with the width of each copy', () => {
		const copies = [{ slot: 200, width: 200 }, { slot: 400, width: 261 }];

		expect(toUploadedImageColumns({ origin: 'http://localhost:8080', id: 'gate', copies, version: 7 })).toEqual({
			screenshotUrl: 'http://localhost:8080/api/images/gate?v=7',
			screenshotCopies: [
				{ url: 'http://localhost:8080/api/images/gate/copies/200?v=7', width: 200 },
				{ url: 'http://localhost:8080/api/images/gate/copies/400?v=7', width: 261 }
			]
		});
	});

	it('gives no copies to an image without, and the time as its version by default', () => {
		const { screenshotUrl, screenshotCopies } = toUploadedImageColumns({ origin: 'http://localhost:8080', id: 'gate', copies: [] });

		expect(screenshotUrl).toMatch(/^http:\/\/localhost:8080\/api\/images\/gate\?v=\d+$/);
		expect(screenshotCopies).toEqual([]);
	});
});

describe('keepPluginImageCopies', () => {
	it('puts the former copies back, and removes the new copy of a slot that had none', async () => {
		await savePluginImageCopies({ images, id: ID, copies: [SMALL_COPY] });
		const putBack = await keepPluginImageCopies({ images, id: ID });
		const newSmall = { slot: 200, width: 150, file: toImageCopyFile({ width: 150, size: 40 }) };
		await savePluginImageCopies({ images, id: ID, copies: [newSmall, LARGE_COPY] });

		await putBack();

		const small = await findPluginImageCopy({ images, id: ID, slot: 200 });
		expect(small.size).toBe(SMALL_COPY.file.size);
		expect(small.httpMetadata.contentType).toBe('image/webp');
		expect(await findPluginImageCopy({ images, id: ID, slot: 400 })).toBeNull();
	});

	it('leaves no copy for an image that had none', async () => {
		const putBack = await keepPluginImageCopies({ images, id: ID });
		await savePluginImageCopies({ images, id: ID, copies: [SMALL_COPY, LARGE_COPY] });

		await putBack();

		expect(await findPluginImageCopy({ images, id: ID, slot: 200 })).toBeNull();
		expect(await findPluginImageCopy({ images, id: ID, slot: 400 })).toBeNull();
	});
});
