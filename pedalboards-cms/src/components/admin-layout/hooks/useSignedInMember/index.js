// Dependencies
import { useCallback, useEffect, useState } from 'react';

// Services
import { MemberService } from '../../../../services';

// Constants
import { CHECKING_SESSION } from '../../constants';

// Utils
import { toFailedSession, toSignedInSession } from '../../utils';

/**
 * @typedef {import('../../utils').AdminSession & { retry: () => void }} SignedInMemberState
 */

/**
 * Asks the API who is signed in, as the session of the site tells it, once, then each time `retry`
 * is called. An answer that comes once the admin is gone is ignored.
 *
 * @returns {SignedInMemberState} The session, and a function that asks again.
 */
const useSignedInMember = () => {
  const [session, setSession] = useState(CHECKING_SESSION);
  // Number of the attempt: asking again starts a new one
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // False once the admin is gone, or once a newer attempt started
    let isCurrent = true;

    MemberService.getSignedInMember().then((answer) => {
      if (isCurrent) setSession(toSignedInSession(answer));
    }, (error) => {
      if (isCurrent) setSession(toFailedSession(error));
    });

    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setSession(CHECKING_SESSION);
    setAttempt(count => count + 1);
  }, []);

  return { ...session, retry };
};

export default useSignedInMember;
