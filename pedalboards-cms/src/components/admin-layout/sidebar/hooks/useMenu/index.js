// Dependencies
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';

// Constants
import { ESCAPE_KEY } from '../../constants';

/**
 * @typedef {object} Menu
 * @property {boolean} isOpen - Whether the menu shows, on a phone.
 * @property {() => void} toggle - Opens the menu, or closes it when it shows.
 */

/**
 * Keeps the open state of the menu that a phone folds under a button. The menu closes when the
 * page changes, as after a click on one of its links, and when Escape is pressed while it shows.
 *
 * @returns {Menu} The state and the function that toggles it.
 */
const useMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [openedOnPath, setOpenedOnPath] = useState(null);
  const { pathname } = useLocation();

  // A menu opened on another page closes: the state follows the page during the render, with no
  // effect that would show the open menu over the new page for one frame
  const isOpenOnThisPage = isOpen && openedOnPath === pathname;

  useEffect(() => {
    if (!isOpenOnThisPage) return undefined;

    const closeOnEscape = event => {
      if (event.key === ESCAPE_KEY) setIsOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);

    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isOpenOnThisPage]);

  const toggle = () => {
    setOpenedOnPath(pathname);
    setIsOpen(!isOpenOnThisPage);
  };

  return { isOpen: isOpenOnThisPage, toggle };
};

export default useMenu;
