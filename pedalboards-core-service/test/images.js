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
