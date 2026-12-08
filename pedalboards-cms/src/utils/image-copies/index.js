// Utils
import { toImageDimension } from 'pedalboards-frontend/src/utils/image-dimension';

// Constants
import {
  IMAGE_COPY_FIELD_PREFIX, IMAGE_COPY_QUALITY, IMAGE_COPY_SLOTS, IMAGE_COPY_SMOOTHING,
  IMAGE_COPY_TYPE, IMAGE_SIZE_FIELDS, MAX_IMAGE_COPY_BYTES, NO_IMAGE_UPLOAD
} from './constants';

/**
 * Size of a picture, in pixels.
 *
 * @typedef {Object} ImageSize
 * @property {number} width - Width of the picture.
 * @property {number} height - Height of the picture.
 */

/**
 * What goes to the API with a picture chosen in the admin.
 *
 * @typedef {Object} ImageUpload
 * @property {ImageSize | null} size - Size of the picture, null when the browser cannot decode it.
 * @property {ImageCopy[]} copies - Its resized copies, narrowest first.
 */

/**
 * Size of a copy to make of a picture.
 *
 * @typedef {Object} ImageCopyPlan
 * @property {number} slot - Widest that the copy may be, one of IMAGE_COPY_SLOTS.
 * @property {number} width - Width of the copy in pixels.
 * @property {number} height - Height of the copy in pixels, in the proportions of the picture.
 */

/**
 * A copy made of a picture, to add to the plugin form.
 *
 * @typedef {Object} ImageCopy
 * @property {string} field - Name of its form field, such as `imageCopy200`.
 * @property {File} file - The copy, a WebP image.
 */

/**
 * Gives the size of a picture in whole pixels.
 *
 * @param {Object} [params]
 * @param {unknown} [params.width] - Width of the picture in pixels.
 * @param {unknown} [params.height] - Height of the picture in pixels.
 * @returns {ImageSize | null} The size, or null unless both sides are whole numbers above 0.
 * @example
 * toImageSize({ width: 261, height: 430 }); // { width: 261, height: 430 }
 * toImageSize({ width: 0, height: 430 }); // null
 */
export const toImageSize = ({ width, height } = {}) => {
  const pictureWidth = toImageDimension(width);
  const pictureHeight = toImageDimension(height);
  const hasSize = pictureWidth !== undefined && pictureHeight !== undefined;

  return hasSize ? { width: pictureWidth, height: pictureHeight } : null;
};

/**
 * Gives the fields that send the size of a picture to the API, which saves it with the picture,
 * so that the cards of the site reserve its place (#388).
 *
 * @param {unknown} size - Size of the picture, from prepareImageUpload.
 * @returns {Record<string, number>} `imageWidth` and `imageHeight`, or no field for anything but a
 *   size of whole pixels.
 * @example
 * toImageSizeFields({ width: 261, height: 430 }); // { imageWidth: 261, imageHeight: 430 }
 * toImageSizeFields(null); // {}
 */
export const toImageSizeFields = (size) => {
  const imageSize = toImageSize(size ?? {});
  if (!imageSize) return {};

  return { [IMAGE_SIZE_FIELDS.width]: imageSize.width, [IMAGE_SIZE_FIELDS.height]: imageSize.height };
};

/**
 * Plans the copies of a picture: one per slot, as wide as the slot or as the picture when it is
 * narrower, and one copy of each width, since a picture narrower than a slot gives the same copy
 * to the slots above it.
 *
 * @param {Object} [params]
 * @param {unknown} [params.width] - Width of the picture in pixels.
 * @param {unknown} [params.height] - Height of the picture in pixels.
 * @returns {ImageCopyPlan[]} The copies, narrowest first; none without a size of whole pixels.
 * @example
 * planImageCopies({ width: 261, height: 430 });
 * // [{ slot: 200, width: 200, height: 330 }, { slot: 400, width: 261, height: 430 }]
 */
export const planImageCopies = ({ width, height } = {}) => {
  const size = toImageSize({ width, height });
  if (!size) return [];

  const plans = IMAGE_COPY_SLOTS.map((slot) => {
    const copyWidth = Math.min(slot, size.width);
    const copyHeight = Math.max(1, Math.round((size.height * copyWidth) / size.width));

    return { slot, width: copyWidth, height: copyHeight };
  });
  const isFirstOfItsWidth = (plan, index) => index === 0 || plan.width !== plans[index - 1].width;

  return plans.filter(isFirstOfItsWidth);
};

/**
 * Gives the name of the form field of the copy of a slot.
 *
 * @param {number} slot - One of IMAGE_COPY_SLOTS.
 * @returns {string} The name, such as `imageCopy200`.
 */
export const toImageCopyField = slot => `${IMAGE_COPY_FIELD_PREFIX}${slot}`;

/**
 * Draws a picture at the size of a copy and writes it as WebP.
 *
 * @param {Object} params
 * @param {CanvasImageSource} params.source - The decoded picture.
 * @param {number} params.width - Width of the copy.
 * @param {number} params.height - Height of the copy.
 * @returns {Promise<Blob | null>} The WebP copy, or null when the browser cannot draw it, or
 *   writes another type in place of WebP, as Safari does.
 */
const encodeImageCopy = ({ source, width, height }) => new Promise((resolve) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    resolve(null);
    return;
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = IMAGE_COPY_SMOOTHING;
  context.drawImage(source, 0, 0, width, height);
  canvas.toBlob((blob) => {
    const isWebpCopy = blob?.type === IMAGE_COPY_TYPE;
    resolve(isWebpCopy ? blob : null);
  }, IMAGE_COPY_TYPE, IMAGE_COPY_QUALITY);
});

/**
 * Decodes a picture, or gives null when the browser cannot.
 *
 * @param {Blob} picture - The chosen picture.
 * @returns {Promise<ImageBitmap | null>} The decoded picture.
 */
const decodePicture = async (picture) => {
  if (typeof createImageBitmap !== 'function') return null;
  try {
    return await createImageBitmap(picture);
  } catch {
    return null;
  }
};

/**
 * Tells whether a copy may go to the API: written, and no larger than it takes.
 *
 * @param {Blob | null} blob - The copy, null when it could not be written.
 * @returns {boolean} Whether it may.
 */
const isSendableCopy = blob => blob !== null && blob.size > 0 && blob.size <= MAX_IMAGE_COPY_BYTES;

/**
 * Prepares what goes to the API with a picture chosen in the admin: its size, which the cards of
 * the site reserve before it loads (#388), and its WebP copies, 200 and 400 pixels wide at most,
 * which they load in place of the picture (decision 0021). A copy that the browser cannot make is
 * left out, so the picture is sent with fewer copies, or none: the site then loads the picture
 * itself, as before. Safari, which writes no WebP, still gives the size.
 *
 * @param {unknown} picture - The chosen picture.
 * @returns {Promise<ImageUpload>} Its size and its copies, narrowest first; neither for anything
 *   but a picture the browser can decode.
 * @example
 * const { size, copies } = await prepareImageUpload(file);
 * copies.forEach(({ field, file }) => formData.append(field, file));
 */
export const prepareImageUpload = async (picture) => {
  if (!(picture instanceof Blob)) return NO_IMAGE_UPLOAD;
  const bitmap = await decodePicture(picture);
  if (!bitmap) return NO_IMAGE_UPLOAD;

  try {
    const size = toImageSize({ width: bitmap.width, height: bitmap.height });
    const plans = planImageCopies(size ?? {});
    const blobs = await Promise.all(plans.map(({ width, height }) => (
      encodeImageCopy({ source: bitmap, width, height }).catch(() => null)
    )));
    const copies = plans
      .map(({ slot }, index) => ({ slot, blob: blobs[index] }))
      .filter(({ blob }) => isSendableCopy(blob))
      .map(({ slot, blob }) => ({
        field: toImageCopyField(slot),
        file: new File([blob], `${slot}.webp`, { type: IMAGE_COPY_TYPE })
      }));

    return { size, copies };
  } finally {
    bitmap.close?.();
  }
};
