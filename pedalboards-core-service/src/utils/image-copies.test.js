import { describe, expect, it } from 'vitest';

import { toImageCopyFile, toImageFile } from '../../test/images.js';
import { MAX_IMAGE_COPY_BYTES } from '../constants.js';
import { InvalidInputError } from '../errors.js';
import { readImageCopies, toImageCopyField } from './image-copies.js';

const IMAGE = toImageFile();

describe('toImageCopyField', () => {
	it('names the field of a copy after its slot', () => {
		expect(toImageCopyField(200)).toBe('imageCopy200');
		expect(toImageCopyField(400)).toBe('imageCopy400');
	});
});

describe('readImageCopies', () => {
	it('reads the copy of each slot with its width, narrowest slot first', async () => {
		const small = toImageCopyFile({ width: 200 });
		const large = toImageCopyFile({ width: 400 });
		await expect(readImageCopies({ files: { imageCopy400: large, imageCopy200: small }, hasImage: true })).resolves.toEqual([
			{ slot: 200, width: 200, file: small },
			{ slot: 400, width: 400, file: large }
		]);
	});

	it('reads copies narrower than their slot, as those of a narrow image', async () => {
		const small = toImageCopyFile({ width: 200 });
		const large = toImageCopyFile({ width: 261 });
		await expect(readImageCopies({ files: { imageCopy200: small, imageCopy400: large }, hasImage: true }))
			.resolves.toEqual([{ slot: 200, width: 200, file: small }, { slot: 400, width: 261, file: large }]);
	});

	it('reads a single copy, as that of an image narrower than the first slot', async () => {
		const copy = toImageCopyFile({ width: 1 });
		await expect(readImageCopies({ files: { imageCopy200: copy }, hasImage: true }))
			.resolves.toEqual([{ slot: 200, width: 1, file: copy }]);
	});

	it.each([
		['no files', undefined],
		['no copies', { image: IMAGE }],
		['empty copy inputs', { imageCopy200: new File([], 'empty.webp', { type: 'image/webp' }) }],
		['copies as text', { imageCopy200: 'copy', imageCopy400: '' }],
		['other fields', { imageCopy100: toImageCopyFile(), imageCopy: toImageCopyFile() }]
	])('gives no copies for %s', async (_case, files) => {
		await expect(readImageCopies({ files, hasImage: true })).resolves.toEqual([]);
	});

	it('gives no copies when called without parameters', async () => {
		await expect(readImageCopies()).resolves.toEqual([]);
	});

	it.each([undefined, false])('refuses copies when hasImage is %j', async (hasImage) => {
		await expect(readImageCopies({ files: { imageCopy200: toImageCopyFile() }, hasImage }))
			.rejects.toThrow(new InvalidInputError('Image copies without an image'));
	});

	it.each([
		['a PNG copy', toImageCopyFile({ type: 'image/png' }), 'Unsupported image copy type'],
		['a copy without type', toImageCopyFile({ type: '' }), 'Unsupported image copy type'],
		['a copy over its largest size', toImageCopyFile({ size: MAX_IMAGE_COPY_BYTES + 1 }), 'Image copy too large'],
		['a PNG file sent as WebP', new File([toImageFile().slice()], 'copy.webp', { type: 'image/webp' }), 'The image copy is not a WebP image'],
		['a copy of width 0', toImageCopyFile({ width: 0 }), 'The image copy is not a WebP image'],
		['a copy one pixel wider than its slot', toImageCopyFile({ width: 201 }), 'The image copy is wider than 200 pixels']
	])('refuses %s', async (_case, copy, message) => {
		await expect(readImageCopies({ files: { imageCopy200: copy }, hasImage: true }))
			.rejects.toThrow(new InvalidInputError(message));
	});

	it('takes a copy of its largest size, and as wide as its slot', async () => {
		const copy = toImageCopyFile({ width: 400, size: MAX_IMAGE_COPY_BYTES });
		await expect(readImageCopies({ files: { imageCopy400: copy }, hasImage: true }))
			.resolves.toEqual([{ slot: 400, width: 400, file: copy }]);
	});
});
