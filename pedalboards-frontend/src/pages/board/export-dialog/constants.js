/** Title of the dialog. */
export const EXPORT_TITLE = 'Export as JSON';

/** Sentence under the title: what the JSON holds. */
export const EXPORT_DESCRIPTION = "The chain in order, with each pedal's LV2 identifier and state.";

/** Names the box of the JSON, which scrolls. */
export const CODE_LABEL = 'JSON of the pedalboard';

/** Text of the button that closes the dialog without a download. */
export const CANCEL_TEXT = 'Cancel';

/** Text of the button that downloads the file, before a download. */
export const DOWNLOAD_TEXT = 'Download .json';

/** Starts the text of the button once the file is downloaded, before its name. */
export const DOWNLOADED_PREFIX = 'Saved as';

/** Shown when the browser cannot build the file. */
export const DOWNLOAD_ERROR_TEXT = 'Could not download the file: copy the JSON above instead.';

/** Type of the downloaded file. */
export const JSON_MEDIA_TYPE = 'application/json';

/** Delay before the address of the file is released, once the download has started, in ms. */
export const RELEASE_DELAY = 1000;

/** Outcomes of a download. */
export const DOWNLOAD_STATES = Object.freeze({
  IDLE: 'idle',
  DONE: 'done',
  FAILED: 'failed'
});
