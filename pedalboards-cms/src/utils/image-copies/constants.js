/**
 * Widths of the resized copies of an uploaded picture, in pixels, as the API takes them: each copy
 * is at most this wide, and as wide as the picture when it is narrower, never enlarged
 * (decision 0021)
 */
export const IMAGE_COPY_SLOTS = Object.freeze([200, 400]);

/** Start of the name of the form field of a copy, which ends with its slot: `imageCopy200` */
export const IMAGE_COPY_FIELD_PREFIX = 'imageCopy';

/** Names of the form fields of the size of the picture, which the API saves with it (#388) */
export const IMAGE_SIZE_FIELDS = Object.freeze({ width: 'imageWidth', height: 'imageHeight' });

/** Type of the copies */
export const IMAGE_COPY_TYPE = 'image/webp';

/** Quality of the copies, from 0 to 1: that of the copies of the seed screenshots (decision 0020) */
export const IMAGE_COPY_QUALITY = 0.85;

/** Largest copy that the API takes: 512 KiB */
export const MAX_IMAGE_COPY_BYTES = 512 * 1024;

/** Smoothing of the canvas that draws a copy: the best that the browser has */
export const IMAGE_COPY_SMOOTHING = 'high';

/**
 * What goes with a picture that the browser cannot decode, or with a decision that approves no
 * picture: neither a size nor copies
 */
export const NO_IMAGE_UPLOAD = Object.freeze({ size: null, copies: Object.freeze([]) });
