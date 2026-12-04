// Dependencies
import { useSyncExternalStore } from 'react';

// Constants
import { THEME_ATTRIBUTE } from '../../../../utils/theme/constants';

// Utils
import { applyTheme, getOtherTheme, readDocumentTheme } from '../../../../utils/theme';

/** Attributes of <html> whose changes the hook follows */
const OBSERVED_ATTRIBUTES = { attributes: true, attributeFilter: [THEME_ATTRIBUTE] };

/** Callbacks of the components that follow the theme */
const listeners = new Set();

/**
 * Calls `onChange` each time the theme attribute of <html> changes.
 *
 * @param {() => void} onChange - Called after each change.
 * @returns {() => void} Stops following the changes.
 */
const subscribeToTheme = (onChange) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, OBSERVED_ATTRIBUTES);
  listeners.add(onChange);

  return () => {
    observer.disconnect();
    listeners.delete(onChange);
  };
};

/** Switches the page to the other theme and keeps it for the next visits */
const toggleTheme = () => {
  applyTheme({ theme: getOtherTheme(readDocumentTheme()) });
  // The observer only reports the change once the click is handled: telling the components now
  // redraws them with the click
  listeners.forEach(listener => listener());
};

/**
 * Theme of the page and a way to switch it. The `data-theme` attribute of <html> is the one
 * source of the theme, set before the first paint by public/theme-init.js: every component using
 * the hook shows the same theme, and follows a change made outside React.
 *
 * @returns {{ theme: string, toggleTheme: () => void }} The theme shown, one of the values of
 *   `THEME`, and a function that switches to the other one.
 */
const useTheme = () => {
  const theme = useSyncExternalStore(subscribeToTheme, readDocumentTheme);

  // A module function, the same on every render
  return { theme, toggleTheme };
};

export default useTheme;
