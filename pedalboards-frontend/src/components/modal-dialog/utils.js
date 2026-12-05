// Constants
import { AUTOFOCUS_ATTRIBUTE } from './constants';

/**
 * Opens a dialog as a modal: the browser puts it above the page, makes the rest of the page inert
 * and closes it on Escape. A browser without modal dialogs, such as the jsdom of the tests, only
 * shows it.
 *
 * @param {HTMLDialogElement} dialog - Dialog to open.
 */
export const openDialog = (dialog) => {
  if (dialog.open) return;

  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
};

/**
 * Closes a dialog that openDialog opened.
 *
 * @param {HTMLDialogElement} dialog - Dialog to close.
 */
export const closeDialog = (dialog) => {
  if (!dialog.open) return;

  if (typeof dialog.close === 'function') {
    dialog.close();
  } else {
    dialog.removeAttribute('open');
  }
};

/**
 * Finds the element of a dialog that takes the focus when it opens: the one marked with
 * `data-autofocus`, such as the link to share, else its first button.
 *
 * @param {HTMLElement} dialog - Open dialog.
 * @returns {HTMLElement | null} The element to focus, or null without any.
 */
export const findInitialFocus = dialog => dialog.querySelector(`[${AUTOFOCUS_ATTRIBUTE}]`) ?? dialog.querySelector('button');

/**
 * Gives the focus back to the element that had it before a dialog opened, unless it left the page
 * meanwhile.
 *
 * @param {Element | null} opener - Element focused before the dialog opened.
 */
export const restoreFocus = (opener) => {
  const canTakeFocus = opener instanceof HTMLElement && opener.isConnected;
  if (canTakeFocus) opener.focus();
};
