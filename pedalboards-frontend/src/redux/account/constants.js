/** Name of the account slice, the key of its state in the store and the prefix of its actions */
export const ACCOUNT_SLICE_NAME = 'account';

/**
 * Steps of the session of the visitor: not asked yet, being read, a member signed in, or nobody,
 * which is also what the site shows when the API cannot tell.
 */
export const ACCOUNT_STATUS = Object.freeze({
  UNKNOWN: 'unknown',
  LOADING: 'loading',
  SIGNED_IN: 'signedIn',
  SIGNED_OUT: 'signedOut'
});

/** Roles of a member, as the API names them (decision 0017). */
export const MEMBER_ROLES = Object.freeze({
  MEMBER: 'member',
  AUTHOR: 'author',
  OWNER: 'owner'
});

/** Status of a suspended account, which the site treats as signed out. */
export const SUSPENDED_STATUS = 'suspended';
