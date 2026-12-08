import { describe, expect, it } from 'vitest';

import { WEBP_HEADER_LENGTH, readWebpWidth } from './webp-width.js';

// First bytes of WebP files that sharp wrote, of the three kinds
const LOSSY_200 = [
	0x52, 0x49, 0x46, 0x46, 0xcc, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
	0xc0, 0x00, 0x00, 0x00, 0x10, 0x12, 0x00, 0x9d, 0x01, 0x2a, 0xc8, 0x00, 0x4a, 0x01
];
const TRANSPARENT_150 = [
	0x52, 0x49, 0x46, 0x46, 0xc8, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x58,
	0x0a, 0x00, 0x00, 0x00, 0x10, 0x00, 0x00, 0x00, 0x95, 0x00, 0x00, 0xf6, 0x00, 0x00
];
const LOSSLESS_400 = [
	0x52, 0x49, 0x46, 0x46, 0x1e, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x4c,
	0x11, 0x00, 0x00, 0x00, 0x2f, 0x8f, 0x81, 0x00, 0x00, 0x07, 0x50, 0x94, 0x22, 0x17
];
const LOSSY_WIDEST = [
	0x52, 0x49, 0x46, 0x46, 0x1e, 0x02, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
	0x12, 0x02, 0x00, 0x00, 0x90, 0x3a, 0x00, 0x9d, 0x01, 0x2a, 0xff, 0x3f, 0x01, 0x00
];

/** Offset of the name of the first chunk */
const CHUNK_NAME_OFFSET = 12;

// The bytes of a file, with some of them changed
const withBytes = ({ bytes, offset, changed }) => {
	const copy = Uint8Array.from(bytes);
	copy.set(changed, offset);
	return copy;
};

describe('readWebpWidth', () => {
	it.each([
		['a lossy image', LOSSY_200, 200],
		['an image with transparency', TRANSPARENT_150, 150],
		['a lossless image', LOSSLESS_400, 400],
		['the widest lossy image', LOSSY_WIDEST, 16383]
	])('reads the width of %s', (_case, bytes, width) => {
		expect(readWebpWidth(Uint8Array.from(bytes))).toBe(width);
	});

	it('reads the width from more bytes than the header', () => {
		const file = new Uint8Array(WEBP_HEADER_LENGTH * 4);
		file.set(LOSSY_200);
		expect(readWebpWidth(file)).toBe(200);
	});

	it('needs every byte of the header', () => {
		expect(readWebpWidth(Uint8Array.from(LOSSY_200).subarray(0, WEBP_HEADER_LENGTH - 1))).toBeNull();
	});

	it.each([
		['a PNG file', withBytes({ bytes: LOSSY_200, offset: 0, changed: [0x89, 0x50, 0x4e, 0x47] })],
		['a RIFF file that is not WebP', withBytes({ bytes: LOSSY_200, offset: 8, changed: [0x57, 0x41, 0x56, 0x45] })],
		['an unknown first chunk', withBytes({ bytes: LOSSY_200, offset: CHUNK_NAME_OFFSET, changed: [0x41, 0x4c, 0x50, 0x48] })],
		['a lossy image without its start code', withBytes({ bytes: LOSSY_200, offset: 23, changed: [0, 0, 0] })],
		['a lossy image of width 0', withBytes({ bytes: LOSSY_200, offset: 26, changed: [0, 0] })],
		['a lossless image without its signature byte', withBytes({ bytes: LOSSLESS_400, offset: 20, changed: [0] })]
	])('refuses %s', (_case, bytes) => {
		expect(readWebpWidth(bytes)).toBeNull();
	});

	it.each([undefined, null, 'RIFF', [...LOSSY_200], new ArrayBuffer(WEBP_HEADER_LENGTH)])(
		'refuses %j, which is no list of bytes',
		(bytes) => {
			expect(readWebpWidth(bytes)).toBeNull();
		}
	);

	it('ignores a chunk name that only an object prototype holds', () => {
		const bytes = withBytes({ bytes: LOSSY_200, offset: CHUNK_NAME_OFFSET, changed: [...'toSt'].map(char => char.charCodeAt(0)) });
		expect(readWebpWidth(bytes)).toBeNull();
	});
});
