/** Pages of the admin that the site links to. */
export const ADMIN_PATHS = Object.freeze({
  /** List of the plugins, where the owner starts. */
  PLUGINS: '/plugins',
  /** Author space: the plugins and the proposals of a member. */
  MY_PLUGINS: '/my-plugins',
  /** Form that proposes a plugin. */
  PROPOSE_PLUGIN: '/my-plugins/new',
  /** Proposals of the members, which wait for the decision of the owner. */
  REVIEW_QUEUE: '/review'
});

/** Slashes at the end of an address, which a path would double. */
export const TRAILING_SLASHES = /\/+$/;
