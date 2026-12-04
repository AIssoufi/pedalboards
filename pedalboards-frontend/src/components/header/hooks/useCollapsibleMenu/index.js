// Dependencies
import {
  useCallback, useEffect, useRef, useState
} from 'react';
import { useLocation } from 'react-router';

// Constants
import { ESCAPE_KEY } from '../../constants';

// Utils
import { isInsideLink } from '../../utils';

/**
 * State of the panel that the menu button of the header shows and hides on small screens. The
 * panel closes when the visitor follows one of its links, presses Escape, which gives the focus
 * back to the button, or reaches another entry of the history by any other way, such as the Back
 * button, even one that was shown before. Must be used inside a router.
 *
 * @returns {{
 *   isOpen: boolean,
 *   toggle: () => void,
 *   closeOnLinkClick: (event: import('react').MouseEvent) => void,
 *   buttonRef: import('react').RefObject<HTMLButtonElement>
 * }} Whether the panel is open, the handler of the button, the click handler of the panel and the
 *   ref of the button.
 */
const useCollapsibleMenu = () => {
  const { key: locationKey } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [shownLocationKey, setShownLocationKey] = useState(locationKey);
  const buttonRef = useRef(null);

  // Each entry of the history has its own key: a new one closes the panel during the render,
  // before the new page shows, rather than in an effect after it
  if (locationKey !== shownLocationKey) {
    setShownLocationKey(locationKey);
    setIsOpen(false);
  }

  const toggle = useCallback(() => {
    setIsOpen(open => !open);
  }, []);

  const closeOnLinkClick = useCallback(event => {
    if (isInsideLink(event.target)) {
      setIsOpen(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const closeOnEscape = event => {
      if (event.key !== ESCAPE_KEY) {
        return;
      }
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  return {
    isOpen, toggle, closeOnLinkClick, buttonRef
  };
};

export default useCollapsibleMenu;
