// Constants
import { PLUGINS_PATHNAME } from '../../constants/routes';

/** Query parameter of the sign-in page that names the page to go back to once signed in. */
export const NEXT_PARAM = 'next';

/** Page to go back to when the sign-in page names none, or one that is not of the site. */
export const DEFAULT_NEXT_PATH = PLUGINS_PATHNAME;

/**
 * Longest page to go back to that the sign-in page keeps: the longest address of the site, a
 * board of many pedals, is far shorter.
 */
export const MAX_NEXT_PATH_LENGTH = 2000;
