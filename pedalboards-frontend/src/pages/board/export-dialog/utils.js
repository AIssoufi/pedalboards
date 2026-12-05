// Constants
import { JSON_MEDIA_TYPE, RELEASE_DELAY } from './constants';

/**
 * Downloads a text as a file: the browser saves it under its name, without leaving the page.
 *
 * @param {Object} params
 * @param {string} params.text - Content of the file.
 * @param {string} params.fileName - Name of the file, such as "funky-wah-rig.json".
 * @param {string} [params.mediaType] - Type of the file. @default 'application/json'
 * @returns {boolean} Whether the download started: false when the browser cannot build the file.
 */
export const downloadTextFile = ({ text, fileName, mediaType = JSON_MEDIA_TYPE }) => {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: mediaType }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    // Released once the browser has read it, which an immediate release may come before
    setTimeout(() => URL.revokeObjectURL(url), RELEASE_DELAY);
    return true;
  } catch {
    return false;
  }
};
