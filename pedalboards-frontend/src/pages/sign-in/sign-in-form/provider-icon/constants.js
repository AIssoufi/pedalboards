/** Side of the mark of a provider, in pixels. */
export const PROVIDER_ICON_SIZE = 18;

/** Grid of the marks. */
export const PROVIDER_ICON_VIEW_BOX = '0 0 24 24';

/** Parts of the mark of Google, each of the color its class reads from the tokens. */
export const GOOGLE_MARK_PARTS = Object.freeze([
  { className: 'provider-icon-google-blue', d: 'M22.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-7.9z' },
  { className: 'provider-icon-google-green', d: 'M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z' },
  { className: 'provider-icon-google-yellow', d: 'M5.8 14.2a6.6 6.6 0 0 1 0-4.4V7H2.1a11 11 0 0 0 0 10l3.7-2.8z' },
  { className: 'provider-icon-google-red', d: 'M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.8C6.7 7.2 9.1 5.4 12 5.4z' }
]);
