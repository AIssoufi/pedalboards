// Dependencies
import { afterEach } from 'vitest';

/**
 * Setup of every test file. No test reaches the network: a fetch that a test does not answer
 * itself, with `vi.spyOn(window, 'fetch')`, rejects at once. Restoring a spy brings this stub
 * back, never the fetch of Node.js.
 */
const unansweredFetch = url => Promise.reject(
  new TypeError(`No test answers the fetch of ${url}: answer it with vi.spyOn(window, 'fetch')`)
);

window.fetch = unansweredFetch;
globalThis.fetch = unansweredFetch;

// The theme of one test never leaks into the next
afterEach(() => {
  window.localStorage.clear();
});

// jsdom has no modal dialog: opening one only sets its `open` attribute, and closing it removes
// the attribute, as a browser does, without the focus trap and the backdrop that tests never see
if (typeof window.HTMLDialogElement.prototype.showModal !== 'function') {
  window.HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  window.HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
}
