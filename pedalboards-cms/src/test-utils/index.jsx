// Dependencies
import { act } from 'react';
import { render as renderWithTestingLibrary } from '@testing-library/react';

/**
 * Renders an element into a container attached to the document, so that forms can be submitted
 * and read. Testing Library unmounts it after each test.
 *
 * @param {import('react').ReactElement} element - Element to render.
 * @returns {{
 *   container: HTMLElement,
 *   rerender: (nextElement: import('react').ReactElement) => void,
 *   unmount: () => void
 * }} The container, a function that renders new props into it, as a parent would, and a function
 * that unmounts the element.
 */
const render = element => renderWithTestingLibrary(element);

/**
 * Waits until the settled promises, such as the mocked requests of a component, have run their
 * callbacks, and lets React apply the state they set.
 *
 * @returns {Promise<void>} A promise resolved on the next turn of the event loop.
 */
const flushPromises = () => act(() => new Promise(resolve => {
  setTimeout(resolve, 0);
}));

/**
 * Submits a form as the browser does, with an event that React handlers can cancel.
 *
 * @param {HTMLFormElement} form - Form to submit.
 */
const submitForm = form => {
  act(() => {
    form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  });
};

export {
  flushPromises,
  render,
  submitForm
};
