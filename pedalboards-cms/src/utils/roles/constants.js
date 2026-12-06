/** Roles of the members, as the API gives them (decision 0017) */
export const ROLES = Object.freeze({ owner: 'owner', author: 'author', member: 'member' });

/** Statuses of an account, as the API gives them: a suspended member can no longer sign in */
export const ACCOUNT_STATUSES = Object.freeze({ active: 'active', suspended: 'suspended' });

/** Name of each role, as the admin shows it */
export const ROLE_TEXTS = Object.freeze({
  [ROLES.owner]: 'Owner',
  [ROLES.author]: 'Plugin author',
  [ROLES.member]: 'Member'
});

/**
 * Roles that open the author space: a member proposes plugins, and their first approved proposal
 * makes them an author
 */
export const AUTHOR_SPACE_ROLES = Object.freeze([ROLES.author, ROLES.member]);
