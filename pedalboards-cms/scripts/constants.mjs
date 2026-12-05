/** Folder of the scripts and the stylesheets of the production build, written by `vite build` */
export const BUILD_ASSETS_URL = new URL('../build/assets/', import.meta.url);

/** Headers file of the production build, which `vite build` copies from `public/` */
export const BUILD_HEADERS_URL = new URL('../build/_headers', import.meta.url);

/** Extension of the stylesheets of the build */
export const STYLE_EXTENSION = '.css';

/**
 * Texts that the stylesheets may not hold: a data: URL, such as a font that Vite inlines, which
 * the Content Security Policy of public/_headers refuses
 */
export const CSP_REFUSED_STYLE_MARKERS = ['data:'];

/** Headers that each path pattern of the headers file must set, for Cloudflare Pages to send */
export const REQUIRED_HEADERS = [
  {
    pattern: '/*',
    headers: [
      'Strict-Transport-Security',
      'X-Frame-Options',
      'X-Robots-Tag',
      'Permissions-Policy',
      // The enforcing policy: Content-Security-Policy-Report-Only, which blocks nothing, does not
      // count
      'Content-Security-Policy'
    ]
  },
  // The long cache of the files that Vite names after a hash of their content
  { pattern: '/assets/*', headers: ['Cache-Control'] }
];
