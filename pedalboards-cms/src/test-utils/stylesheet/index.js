// Dependencies
import { join } from 'node:path';
import { compile } from 'sass';
import { onTestFinished } from 'vitest';

// A path rather than a URL, which jsdom would resolve against the address of its page
const SOURCE_FOLDER = join(import.meta.dirname, '../..');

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

export { applyStylesheets, compileStylesheet };
