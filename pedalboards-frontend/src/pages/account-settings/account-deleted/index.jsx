// Dependencies
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

// Constants
import { PLUGINS_PATHNAME } from '../../../constants/routes';
import { BACK_TEXT, HEADING_TEXT, MESSAGE_TEXT } from './constants';

// Style
import './style.scss';

/**
 * Goodbye shown once the account is deleted: it says that the data is erased and that the member
 * is signed out, and leads back to the catalogue. Its heading takes the focus, as the settings it
 * replaces are gone.
 */
const AccountDeleted = () => {
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="account-deleted">
      <h1 ref={headingRef} className="account-deleted-heading" tabIndex={-1}>{HEADING_TEXT}</h1>
      <p className="account-deleted-text">{MESSAGE_TEXT}</p>
      <Link className="account-deleted-back" to={PLUGINS_PATHNAME}>{BACK_TEXT}</Link>
    </div>
  );
};

export default AccountDeleted;
