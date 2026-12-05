// Dependencies
import { useEffect, useMemo } from 'react';

/**
 * Tells whether the browser can show a chosen file before it is sent.
 *
 * @param {unknown} picture - Chosen file.
 * @returns {boolean} Whether the value is a file and the browser makes addresses of files.
 */
const canShowPicture = picture => (
  picture instanceof Blob && typeof URL.createObjectURL === 'function'
);

/**
 * Makes the address of a chosen picture.
 *
 * @param {unknown} picture - Chosen file.
 * @returns {string} The address, or an empty text when the browser cannot make one.
 */
const toPictureUrl = picture => {
  if (!canShowPicture(picture)) return '';

  try {
    return URL.createObjectURL(picture);
  } catch {
    return '';
  }
};

/**
 * Gives an address that shows a chosen picture before it is sent, and frees it once the picture
 * changes or the component leaves.
 *
 * @param {unknown} picture - Chosen file.
 * @returns {string} The address of the file, or an empty text without a file.
 */
const usePictureUrl = picture => {
  const pictureUrl = useMemo(() => toPictureUrl(picture), [picture]);

  useEffect(() => () => {
    if (pictureUrl !== '') URL.revokeObjectURL(pictureUrl);
  }, [pictureUrl]);

  return pictureUrl;
};

export default usePictureUrl;
