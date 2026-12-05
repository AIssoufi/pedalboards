// Dependencies
import { useEffect, useState } from 'react';

// Services
import { PedalboardService } from '../../../../../../services';

// Constants
import { CHECKING_OWNER, OWNER_STATUS, UNCONFIRMED_OWNER } from '../../constants';

// Utils
import { readOwnerEmail } from '../../utils';

/**
 * @typedef {Object} SignedInOwner
 * @property {string} status - One of OWNER_STATUS.
 * @property {string} email - Email of the signed-in owner, empty until the API gives it.
 */

/**
 * Asks the API who is signed in, once, as the token of Cloudflare Access tells it. Any failure
 * leaves the session unconfirmed: an ended session, or an API that gives no answer. An answer
 * that comes once the side bar is gone is ignored.
 *
 * @returns {SignedInOwner} The status of the session and the email of the owner.
 */
const useSignedInOwner = () => {
  const [owner, setOwner] = useState(CHECKING_OWNER);

  useEffect(() => {
    // False once the side bar is gone
    let isMounted = true;

    PedalboardService.getSignedInOwner().then((answer) => {
      if (!isMounted) return;

      setOwner({ status: OWNER_STATUS.SIGNED_IN, email: readOwnerEmail(answer) });
    }, () => {
      if (!isMounted) return;

      setOwner(UNCONFIRMED_OWNER);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  return owner;
};

export default useSignedInOwner;
