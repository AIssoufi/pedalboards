// Pictures of the tests, whose first bytes match their type, as the proposals of the members need.

/** First bytes of each type of picture */
const SIGNATURES = {
	'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
	'image/jpeg': [0xff, 0xd8, 0xff, 0xe0],
	'image/gif': [0x47, 0x49, 0x46, 0x38, 0x39, 0x61],
	'image/webp': [0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]
};

/**
 * Builds a picture whose first bytes match its type, followed by zeros.
 *
 * @param {Object} [params]
 * @param {string} [params.type] - Type of the picture, `image/png` by default.
 * @param {number} [params.size] - Size in bytes, at least that of its first bytes; 64 by default.
 * @param {string} [params.name] - File name.
 * @returns {File} The picture.
 */
export const toImageFile = ({ type = 'image/png', size = 64, name = 'pedal.png' } = {}) => {
	const bytes = new Uint8Array(size);
	bytes.set(SIGNATURES[type] ?? []);
	return new File([bytes], name, { type });
};

/** First bytes of a lossy WebP image, as sharp writes it, whose width sits at LOSSY_WEBP_WIDTH_OFFSET */
const LOSSY_WEBP_HEADER = [
	0x52, 0x49, 0x46, 0x46, 0xcc, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
	0xc0, 0x00, 0x00, 0x00, 0x10, 0x12, 0x00, 0x9d, 0x01, 0x2a, 0xc8, 0x00, 0x4a, 0x01
];

/** Offset of the width of a lossy WebP image, on 2 bytes, little-endian */
const LOSSY_WEBP_WIDTH_OFFSET = 26;

/**
 * Builds a resized copy of an uploaded image, as the admin sends it: a WebP file whose header gives
 * its width, followed by zeros.
 *
 * @param {Object} [params]
 * @param {number} [params.width] - Width that its header gives, 200 by default.
 * @param {number} [params.size] - Size in bytes, at least that of its header; 64 by default.
 * @param {string} [params.type] - Type of the file, `image/webp` by default.
 * @returns {File} The copy.
 */
export const toImageCopyFile = ({ width = 200, size = 64, type = 'image/webp' } = {}) => {
	const bytes = new Uint8Array(size);
	bytes.set(LOSSY_WEBP_HEADER);
	new DataView(bytes.buffer).setUint16(LOSSY_WEBP_WIDTH_OFFSET, width, true);
	return new File([bytes], `copy-${width}.webp`, { type });
};
