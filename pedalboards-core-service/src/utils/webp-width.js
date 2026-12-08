// Reads the width of a WebP image from its first bytes, without decoding it: the copies that the
// admin makes of an uploaded image say how wide they are this way (decision 0021). The layout of
// each kind of WebP file is in https://developers.google.com/speed/webp/docs/riff_container.

/** Number of first bytes that hold the width, in every kind of WebP file */
export const WEBP_HEADER_LENGTH = 30;

/** `RIFF` at the start of the file, then `WEBP` after the size of the file */
const RIFF_SIGNATURE = { offset: 0, text: 'RIFF' };
const WEBP_SIGNATURE = { offset: 8, text: 'WEBP' };

/** Offset of the name of the first chunk, which tells the kind of file */
const CHUNK_NAME_OFFSET = 12;

/** Length of the name of a chunk */
const CHUNK_NAME_LENGTH = 4;

/** Offset of the data of the first chunk */
const CHUNK_DATA_OFFSET = 20;

/** Lossy image: the bytes of its key frame start code, after the 3 bytes of its frame tag */
const LOSSY_START_CODE = { offset: CHUNK_DATA_OFFSET + 3, bytes: [0x9d, 0x01, 0x2a] };

/** Lossy image: offset of its width, on 14 bits of 2 bytes, little-endian */
const LOSSY_WIDTH_OFFSET = CHUNK_DATA_OFFSET + 6;

/** Lossless image: its signature byte, then its width minus 1 on the 14 bits that follow */
const LOSSLESS_SIGNATURE = { offset: CHUNK_DATA_OFFSET, byte: 0x2f };

/** Extended image: offset of the width of its canvas minus 1, on 3 bytes, little-endian */
const EXTENDED_WIDTH_OFFSET = CHUNK_DATA_OFFSET + 4;

/** Keeps the 14 bits of a width */
const FOURTEEN_BITS = 0x3fff;

/** Bits in a byte */
const BYTE_BITS = 8;

/**
 * Reads an unsigned little-endian integer.
 *
 * @param {Object} params
 * @param {Uint8Array} params.bytes - First bytes of the file.
 * @param {number} params.offset - Offset of its first byte.
 * @param {number} params.length - Number of its bytes.
 * @returns {number} The integer.
 */
const readLittleEndian = ({ bytes, offset, length }) => bytes
	.subarray(offset, offset + length)
	.reduceRight((value, byte) => (value << BYTE_BITS) | byte, 0);

/**
 * Reads text of ASCII characters.
 *
 * @param {Object} params
 * @param {Uint8Array} params.bytes - First bytes of the file.
 * @param {number} params.offset - Offset of its first character.
 * @param {number} params.length - Number of its characters.
 * @returns {string} The text.
 */
const readText = ({ bytes, offset, length }) => String.fromCharCode(...bytes.subarray(offset, offset + length));

/**
 * Tells whether the bytes hold a text at its offset.
 *
 * @param {Object} params
 * @param {Uint8Array} params.bytes - First bytes of the file.
 * @param {{ offset: number, text: string }} params.signature - The text and its offset.
 * @returns {boolean} Whether they do.
 */
const hasText = ({ bytes, signature: { offset, text } }) => readText({ bytes, offset, length: text.length }) === text;

/**
 * Reads the width of a lossy image, after the start code of its key frame.
 *
 * @param {Uint8Array} bytes - First bytes of the file.
 * @returns {number | null} The width, or null without the start code.
 */
const readLossyWidth = (bytes) => {
	const hasStartCode = LOSSY_START_CODE.bytes.every((byte, index) => bytes[LOSSY_START_CODE.offset + index] === byte);
	if (!hasStartCode) {
		return null;
	}
	return readLittleEndian({ bytes, offset: LOSSY_WIDTH_OFFSET, length: 2 }) & FOURTEEN_BITS;
};

/**
 * Reads the width of a lossless image, after its signature byte.
 *
 * @param {Uint8Array} bytes - First bytes of the file.
 * @returns {number | null} The width, or null without the signature byte.
 */
const readLosslessWidth = (bytes) => {
	if (bytes[LOSSLESS_SIGNATURE.offset] !== LOSSLESS_SIGNATURE.byte) {
		return null;
	}
	return (readLittleEndian({ bytes, offset: LOSSLESS_SIGNATURE.offset + 1, length: 2 }) & FOURTEEN_BITS) + 1;
};

/**
 * Reads the width of the canvas of an extended image, the kind that a picture with transparency
 * takes.
 *
 * @param {Uint8Array} bytes - First bytes of the file.
 * @returns {number} The width.
 */
const readExtendedWidth = bytes => readLittleEndian({ bytes, offset: EXTENDED_WIDTH_OFFSET, length: 3 }) + 1;

/** Reader of the width of each kind of WebP file, by the name of its first chunk */
const WIDTH_READERS = {
	'VP8 ': readLossyWidth,
	VP8L: readLosslessWidth,
	VP8X: readExtendedWidth
};

/**
 * Reads the width of a WebP image from its first bytes.
 *
 * @param {Uint8Array} bytes - Its first WEBP_HEADER_LENGTH bytes, or more.
 * @returns {number | null} The width in pixels, or null when the bytes are not the start of a WebP
 *   image, or are too few.
 * @example
 * readWebpWidth(new Uint8Array(await copy.slice(0, WEBP_HEADER_LENGTH).arrayBuffer())); // 200
 */
export const readWebpWidth = (bytes) => {
	const isWebp = bytes instanceof Uint8Array
		&& bytes.length >= WEBP_HEADER_LENGTH
		&& hasText({ bytes, signature: RIFF_SIGNATURE })
		&& hasText({ bytes, signature: WEBP_SIGNATURE });
	if (!isWebp) {
		return null;
	}
	const chunkName = readText({ bytes, offset: CHUNK_NAME_OFFSET, length: CHUNK_NAME_LENGTH });
	const readWidth = Object.hasOwn(WIDTH_READERS, chunkName) ? WIDTH_READERS[chunkName] : null;
	const width = readWidth?.(bytes) ?? null;
	return width > 0 ? width : null;
};
