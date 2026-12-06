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
    description: 'Shown on your public pedalboards.'
  }),
  SIGN_IN_METHODS: Object.freeze({
    id: 'sign-in-methods',
    title: 'Sign-in methods',
    description: 'Keep at least one, so you can always get back in.'
  }),
  YOUR_DATA: Object.freeze({
    id: 'your-data',
    title: 'Your data',
    description: 'What Pedalboards keeps about you: your profile, your sign-in methods, your pedalboards '
      + 'and your favourites.'
  }),
  DELETE: Object.freeze({
    id: 'delete-account',
    title: 'Delete the account',
    description: 'Your profile, sign-in methods, pedalboards and favourites are erased.'
  })
});

/** The sections in their order. */
export const SECTION_LIST = Object.freeze(Object.values(SECTIONS));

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

/** Name of the side list of the sections, and its title. */
export const NAV_LABEL = 'Your account';
