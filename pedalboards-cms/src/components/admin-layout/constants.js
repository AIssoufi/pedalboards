/** States of the session of the person who opens the admin, as the API tells them */
export const SESSION_STATUS = Object.freeze({
  CHECKING: 'checking',
  SIGNED_IN: 'signed-in',
  SIGNED_OUT: 'signed-out',
  SUSPENDED: 'suspended',
  UNREACHABLE: 'unreachable'
});

/** The session while the admin asks the API who is signed in */
export const CHECKING_SESSION = Object.freeze({ status: SESSION_STATUS.CHECKING, member: null, detail: '' });

/** Status of the API when no one is signed in */
export const SIGNED_OUT_STATUS = 401;

/** Status of the API when the account of the session is suspended */
export const SUSPENDED_STATUS = 403;

/** Role of the person who may open the pages of the admin */
export const OWNER_ROLE = 'owner';

/** Text of the screen while the admin asks the API who is signed in */
export const CHECKING_TEXT = 'Checking who is signed in…';

/** What the admin cannot do while the API gives no answer */
export const UNREACHABLE_DESCRIPTION = 'The admin cannot tell who is signed in.';
