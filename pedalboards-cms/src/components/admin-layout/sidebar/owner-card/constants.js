/** States of the signed-in owner, as the API tells them */
export const OWNER_STATUS = Object.freeze({
  CHECKING: 'checking',
  SIGNED_IN: 'signed-in',
  UNCONFIRMED: 'unconfirmed'
});

/** The owner while the API is asked who is signed in */
export const CHECKING_OWNER = Object.freeze({ status: OWNER_STATUS.CHECKING, email: '' });

/** The owner when the API could not confirm the session: it ended, or the API gave no answer */
export const UNCONFIRMED_OWNER = Object.freeze({ status: OWNER_STATUS.UNCONFIRMED, email: '' });

/** Text of the card while the API is asked who is signed in */
export const CHECKING_TEXT = 'Checking who is signed in…';

/** Role of the signed-in person, the only one that the admin has */
export const OWNER_ROLE_TEXT = 'Owner';

/** Name of the signed-in owner when the API gives no email */
export const NO_EMAIL_TEXT = 'Signed in';

/** Text of the card when the API could not confirm the session */
export const UNCONFIRMED_TEXT = 'Session not confirmed';

/**
 * Text of the link that loads the page again: Cloudflare Access shows its login first when the
 * session ended
 */
export const SIGN_IN_AGAIN_TEXT = 'Sign in again';
