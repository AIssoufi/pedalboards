// Constants
import { THEME } from '../../utils/theme/constants';

/** Name of the button for each theme shown: the theme a click switches to */
export const THEME_BUTTON_LABELS = Object.freeze({
  [THEME.DARK]: 'Switch to light theme',
  [THEME.LIGHT]: 'Switch to dark theme'
});

/** Side of the icon, in pixels */
export const THEME_ICON_SIZE = 18;

/**
 * Line icons of the design, drawn in a 24 by 24 box: the solid sun of Font Awesome reads as a
 * gear at this size
 */
export const THEME_ICON_VIEW_BOX = '0 0 24 24';

/** Rays of the sun shown in the dark theme, around a circle of radius 4 at the center */
export const SUN_RAYS_PATH = 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2'
  + 'M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4';

/** Crescent of the moon shown in the light theme */
export const MOON_PATH = 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z';
