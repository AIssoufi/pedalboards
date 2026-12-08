// Dependencies
import {
  cleanup, fireEvent, render, screen
} from '@testing-library/react';

// Constants
import {
  THEME, THEME_ATTRIBUTE, THEME_COLOR, THEME_COLOR_SELECTOR, THEME_STORAGE_KEY
} from '../../utils/theme/constants';
import { THEME_BUTTON_LABELS } from './constants';

import ThemeButton from './index';

const SWITCH_TO_LIGHT = THEME_BUTTON_LABELS[THEME.DARK];
const SWITCH_TO_DARK = THEME_BUTTON_LABELS[THEME.LIGHT];

const setShownTheme = (theme) => {
  document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
};

/**
 * Reads the name of the icon of the button.
 *
 * @param {HTMLElement} button - The theme button.
 * @returns {string | null} The `data-icon` of its svg, such as 'sun'.
 */
const readIconName = button => button.querySelector('svg')?.getAttribute('data-icon') ?? null;

describe('ThemeButton', () => {
  afterEach(() => {
    // Unmounts first: resetting the theme under a mounted component would redraw it outside act
    cleanup();
    window.localStorage.clear();
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
    document.querySelectorAll(THEME_COLOR_SELECTOR).forEach(tag => tag.remove());
  });

  it('names the light theme and shows a sun in the dark theme', () => {
    setShownTheme(THEME.DARK);

    render(<ThemeButton />);

    const button = screen.getByRole('button', { name: 'Switch to light theme' });
    expect(readIconName(button)).toBe('sun');
    expect(button.getAttribute('title')).toBe(SWITCH_TO_LIGHT);
  });

  it('names the dark theme and shows a moon in the light theme', () => {
    setShownTheme(THEME.LIGHT);

    render(<ThemeButton />);

    const button = screen.getByRole('button', { name: 'Switch to dark theme' });
    expect(readIconName(button)).toBe('moon');
    expect(button.getAttribute('title')).toBe(SWITCH_TO_DARK);
  });

  it('acts as in the dark theme when the page names no theme', () => {
    render(<ThemeButton />);

    expect(screen.getByRole('button', { name: SWITCH_TO_LIGHT })).toBeDefined();
  });

  it('switches to the light theme on a click, and saves it', () => {
    setShownTheme(THEME.DARK);
    render(<ThemeButton />);

    fireEvent.click(screen.getByRole('button', { name: SWITCH_TO_LIGHT }));

    const button = screen.getByRole('button', { name: SWITCH_TO_DARK });
    expect(readIconName(button)).toBe('moon');
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(THEME.LIGHT);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEME.LIGHT);
  });

  it('switches back to the dark theme on a second click', () => {
    setShownTheme(THEME.DARK);
    render(<ThemeButton />);

    fireEvent.click(screen.getByRole('button', { name: SWITCH_TO_LIGHT }));
    fireEvent.click(screen.getByRole('button', { name: SWITCH_TO_DARK }));

    expect(screen.getByRole('button', { name: SWITCH_TO_LIGHT })).toBeDefined();
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEME.DARK);
  });

  it('gives the browser bar the page color of the theme of each switch', () => {
    // The theme-color tag of index.html, in the color of the dark theme
    const themeColorTag = document.createElement('meta');
    themeColorTag.setAttribute('name', 'theme-color');
    themeColorTag.setAttribute('content', THEME_COLOR[THEME.DARK]);
    document.head.append(themeColorTag);
    const readBarColor = () => document.querySelector(THEME_COLOR_SELECTOR).getAttribute('content');
    setShownTheme(THEME.DARK);
    render(<ThemeButton />);

    fireEvent.click(screen.getByRole('button', { name: SWITCH_TO_LIGHT }));
    expect(readBarColor()).toBe(THEME_COLOR[THEME.LIGHT]);

    fireEvent.click(screen.getByRole('button', { name: SWITCH_TO_DARK }));
    expect(readBarColor()).toBe(THEME_COLOR[THEME.DARK]);
  });

  it('hides its icon from screen readers, which read its name', () => {
    render(<ThemeButton />);

    const icon = screen.getByRole('button').querySelector('svg');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('focusable')).toBe('false');
  });

  it('is a button that submits no form', () => {
    render(<ThemeButton />);

    expect(screen.getByRole('button').getAttribute('type')).toBe('button');
  });
});
