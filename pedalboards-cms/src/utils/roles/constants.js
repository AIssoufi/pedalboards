/** Roles of the members, as the API gives them (decision 0017) */
export const ROLES = Object.freeze({ owner: 'owner', author: 'author', member: 'member' });

/**
 * Roles that open the author space: a member proposes plugins, and their first approved proposal
 * makes them an author
 */
export const AUTHOR_SPACE_ROLES = Object.freeze([ROLES.author, ROLES.member]);
