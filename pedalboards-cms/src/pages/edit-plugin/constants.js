/** Title of the page while its plugin loads, or when it cannot load */
export const PAGE_TITLE = 'Edit the plugin';

/** Status of the page while its plugin loads */
export const LOADING_TEXT = 'Loading the plugin…';

/** Message of an answer that holds no plugin */
export const NO_PLUGIN_MESSAGE = 'The plugin service gave no plugin back';

/** What the banner of an unreachable API says on this page */
export const UNREACHABLE_DESCRIPTION = 'The plugin could not load and changes cannot be saved.';

/** Failure of an answer that holds no plugin */
export const NO_PLUGIN_FAILURE = Object.freeze({
  message: NO_PLUGIN_MESSAGE, isUnreachable: false, detail: ''
});
