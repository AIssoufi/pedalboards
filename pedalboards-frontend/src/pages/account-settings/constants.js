/** Name of the page, in its heading and its tab. */
export const PAGE_NAME = 'Account settings';

/** Where the data of the page stands: read, or not read. */
export const LOAD_STATUSES = Object.freeze({
  LOADING: 'loading',
  READY: 'ready',
  FAILED: 'failed'
});

/** Texts of the page while its data loads, or when it could not. */
export const LOADING_TEXT = 'Loading your account…';
export const LOAD_ERROR_TEXT = 'Could not load your account. Check your connection and try again.';
export const RETRY_TEXT = 'Try again';

/** Sections of the page, in their order, which the side list links to. */
export const SECTIONS = Object.freeze({
  PROFILE: Object.freeze({
    id: 'profile',
    title: 'Profile',
    description: 'Shown on your public pedalboards and on the plugins you propose.'
  }),
  SIGN_IN_METHODS: Object.freeze({
    id: 'sign-in-methods',
    title: 'Sign-in methods',
    description: 'Keep at least one, so you can always get back in.'
  }),
  PLUGINS: Object.freeze({
    id: 'plugins',
    title: 'Plugins'
  }),
  YOUR_DATA: Object.freeze({
    id: 'your-data',
    title: 'Your data',
    description: 'What Pedalboards keeps about you: your profile, your sign-in methods, your pedalboards, '
      + 'your favourites and the plugins you proposed.'
  }),
  DELETE: Object.freeze({
    id: 'delete-account',
    title: 'Delete the account',
    description: 'Your profile, sign-in methods, pedalboards, favourites and proposals are erased. '
      + 'Plugins already in the library stay, credited to a former member.'
  })
});

/** The sections in their order. */
export const SECTION_LIST = Object.freeze(Object.values(SECTIONS));

/**
 * Sentence of the Plugins section, by role: an author already has plugins in the library, a member
 * may propose one. The owner, who manages the catalogue in the admin, has no such section.
 */
export const PLUGINS_TEXTS = Object.freeze({
  author: 'You are the author of plugins in the library. Changes you propose go through a review '
    + 'before they go live.',
  member: 'Missing a plugin? Propose it: the owner of the site reviews it before it appears in the '
    + 'library.'
});

/**
 * Sentence of an author once the API gives the count of their plugins, from the design of the
 * accounts package (`docs/design/accounts/design-source/site/AccountSettings.dc.html`): "You are
 * the author of 2 plugins.", then the review.
 */
export const AUTHOR_COUNT_TEXT_START = 'You are the author of';
export const PLUGIN_WORD = 'plugin';
export const AUTHOR_REVIEW_TEXT = 'Changes you propose go through a quick review before they go live.';

/** Texts of the section of the data. */
export const DOWNLOAD_TEXT = 'Download my data (JSON)';
export const DATA_USE_TEXT = 'How your data is used';

/** Arrow into a tray of the download link, from the design, in 24 by 24. */
export const DOWNLOAD_ICON_PATH = 'M12 4v11M7 10l5 5 5-5M5 20h14';

/** Side of the icons of the page, in pixels, drawn in 24 by 24. */
export const ICON_SIZE = 16;
export const ICON_VIEW_BOX = '0 0 24 24';

/** Name of the parameter in which the API names why a GitHub or Google account was not linked. */
export const LINK_ERROR_PARAM = 'error';

/**
 * Parameter, and its value, that marks the return from signing in again once it failed, so that
 * the error reads as one of the sign-in, not of a link.
 */
export const SIGN_IN_AGAIN_PARAM = 'again';
export const SIGN_IN_AGAIN_VALUE = '1';

/** Name of the side list of the sections, and its title. */
export const NAV_LABEL = 'Your account';
