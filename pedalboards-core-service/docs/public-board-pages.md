# Pages of the public pedalboards

Robots that build link previews read the HTML of a page without running its scripts. So the Worker
also serves `pedalboards.issoufi.fr/b/*`
([decision 0018](../../docs/decisions/0018-link-previews-of-the-public-pedalboards.md)): it reads
the page of the site at `/`, which its routes do not cover, from Cloudflare Pages, and writes the
title, the description and the Open Graph tags of the board into it with `HTMLRewriter`. The site
then draws the page as for any other address.

- A path without a public board, `/b/<slug>` of a private one included, keeps the page of the site
  with a `404`, which robots leave out.
- The page keeps the headers of the site, its security headers among them, without its `ETag`.
- When D1 fails, the page of the site goes as it is, and the site reads the board itself.
- The local API has no such page: `pnpm dev` of the site serves `/b/*` itself.
