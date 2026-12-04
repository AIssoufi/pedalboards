// Hooks
import useTheme from './hooks/useTheme';

// Constants
import { THEME } from '../../utils/theme/constants';
import {
  MOON_PATH, SUN_RAYS_PATH, THEME_BUTTON_LABELS, THEME_ICON_SIZE, THEME_ICON_VIEW_BOX
} from './constants';

// Style
import './style.scss';

/**
 * Icon button that switches the site between its dark and light themes, and keeps the choice for
 * the next visits. It shows a sun in the dark theme and a moon in the light one, and its name says
 * which theme a click switches to.
 */
const ThemeButton = () => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === THEME.DARK;
  const label = THEME_BUTTON_LABELS[theme];

  return (
    <button
      type="button"
      className="theme-button"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
    >
      <svg
        className="theme-button-icon"
        data-icon={isDark ? 'sun' : 'moon'}
        width={THEME_ICON_SIZE}
        height={THEME_ICON_SIZE}
        viewBox={THEME_ICON_VIEW_BOX}
        aria-hidden="true"
        focusable="false"
      >
        {isDark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d={SUN_RAYS_PATH} />
          </>
        ) : (
          <path d={MOON_PATH} />
        )}
      </svg>
    </button>
  );
};

export default ThemeButton;
