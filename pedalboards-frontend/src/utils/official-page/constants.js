/** Start of an address that the pages link to, any other one being unsafe or broken. */
export const WEB_ADDRESS_PATTERN = /^https?:\/\//i;

/**
 * Mark of a broken host. Chromium escapes the characters that a host cannot hold (`my%20site.org`),
 * where the API and the other browsers refuse the address.
 */
export const ESCAPE_MARK = '%';

/** Start of a host that the pages leave out when they name a site. */
export const WWW_PREFIX = 'www.';
