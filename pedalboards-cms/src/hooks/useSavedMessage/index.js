// Dependencies
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

// Utils
import { readSavedMessage } from '../../utils/saved-message';

/**
 * Keeps the message that a navigation carried to the page, such as "Gate created" or "Gate
 * deleted", to show it in a toast. Once read, the message leaves the entry of the history, so that
 * a reload or Back does not show it again; a later navigation that carries one replaces it.
 *
 * @returns {[string, (message: string) => void]} The message, empty without one, and the
 *   function that changes it, such as after a save on the page.
 */
const useSavedMessage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const carriedMessage = readSavedMessage(location.state);
  const [message, setMessage] = useState(carriedMessage);
  const [readKey, setReadKey] = useState(location.key);

  // A later navigation that carries a message shows it in place of the current one
  if (location.key !== readKey) {
    setReadKey(location.key);
    if (carriedMessage !== '') setMessage(carriedMessage);
  }

  // The page keeps the message: the entry of the history drops it, with the same address
  useEffect(() => {
    if (carriedMessage === '') return;

    navigate(`${location.pathname}${location.search}`, { replace: true });
  }, [carriedMessage, location.pathname, location.search, navigate]);

  return [message, setMessage];
};

export default useSavedMessage;
