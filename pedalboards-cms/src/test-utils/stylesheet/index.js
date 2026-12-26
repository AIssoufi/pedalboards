// Dependencies
import { join } from 'node:path';
import { compile } from 'sass';
import { onTestFinished } from 'vitest';

// A path rather than a URL, which jsdom would resolve against the address of its page
const SOURCE_FOLDER = join(import.meta.dirname, '../..');

// Query of `$top-bar-max-width` in `styles/_layout.scss`, up to which the admin is a phone page
const PHONE_QUERY = '(max-width: 767px)';

/**
 * Compiles a stylesheet of the admin, since Vitest leaves the imported ones empty.
 *
 * @param {string} path - Path of the stylesheet from `src`, such as
 *   `components/toast/style.scss`.
 * @returns {string} Its CSS.
 */
const compileStylesheet = path => (
  compile(join(SOURCE_FOLDER, path), { loadPaths: [SOURCE_FOLDER] }).css
);

/**
 * Applies stylesheets of the admin to the page until the end of the test, so that
 * `getComputedStyle` reads what they give to the rendered elements.
 *
 * @param {...string} paths - Paths of the stylesheets from `src`, in the order of the page.
 */
const applyStylesheets = (...paths) => {
  const elements = paths.map(path => {
    const element = document.createElement('style');
    element.textContent = compileStylesheet(path);

    return element;
  });

  document.head.append(...elements);
  onTestFinished(() => elements.forEach(element => element.remove()));
};

/**
 * Puts the rules that a stylesheet keeps for a phone in the place of their media query, which jsdom
 * never matches.
 *
 * @param {CSSStyleSheet} sheet - Stylesheet already in the page.
 */
const applyPhoneRules = sheet => {
  // From the last one, since each change moves the rules that follow it
  Array.from(sheet.cssRules, (rule, index) => ({ rule, index })).reverse().forEach(({ rule, index }) => {
    if (rule.media?.mediaText !== PHONE_QUERY) return;

    const phoneRules = Array.from(rule.cssRules, ({ cssText }) => cssText).reverse();
    sheet.deleteRule(index);
    phoneRules.forEach(cssText => sheet.insertRule(cssText, index));
  });
};

/**
 * Applies stylesheets of the admin as {@link applyStylesheets} does, on a screen of at most 767 px.
 *
 * @param {...string} paths - Paths of the stylesheets from `src`, in the order of the page.
 */
const applyPhoneStylesheets = (...paths) => {
  applyStylesheets(...paths);
  Array.from(document.styleSheets).forEach(applyPhoneRules);
};

export { applyPhoneStylesheets, applyStylesheets, compileStylesheet };
