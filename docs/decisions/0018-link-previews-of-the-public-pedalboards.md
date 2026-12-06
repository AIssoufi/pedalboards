# 0018. The Worker serves the pages of the public pedalboards, for their link previews

- Date: 2026-12-06
- Status: Accepted

## Context

- A member can make a pedalboard public, and share its page, `/b/<slug>`
  ([#295](https://github.com/AIssoufi/pedalboards/issues/295), decision
  [0017](0017-member-accounts-and-plugin-authors.md)). The ticket asks for the Open Graph tags of
  that page, so that a shared link shows the board in its preview.
- The site is a single page app on Cloudflare Pages: Pages serves the same `index.html` for every
  address, and React draws the page. Its Open Graph tags are those of the whole site.
- The robots that build link previews (chat apps, social networks) read the HTML without running
  its scripts. Tags that React writes once the board is read never reach them.
- The Worker of the API already runs on two routes of the zone, `pedalboards.issoufi.fr/api/*` and
  `admin.pedalboards.issoufi.fr/api/*`, and reads D1. Pages serves everything else of the site.
- A request that a Worker on a route sends to its own zone goes to the origin, Pages here, and
  never to a Worker
  ([routes and domains](https://developers.cloudflare.com/workers/configuration/routing/)).

## Decision

- The Worker takes a third route, `pedalboards.issoufi.fr/b/*`. Its entry hands those requests to
  `serveBoardPage` before Express, and every other one to the Express app as before.
- `serveBoardPage` reads the page of the site at `/`, which none of its routes covers, so that a
  change of routing could never make it call itself. It reads the board by its slug as
  `GET /api/boards/:slug` does, then writes the `<title>`, the `description` and the `og:title`
  and `og:description` tags of the board into the page with `HTMLRewriter`, as it streams. It
  adds the `og:url` of the board at the end of the head, as the page of the site declares none
  ([#214](https://github.com/AIssoufi/pedalboards/issues/214)), and removes any other. The image
  stays the preview of the site.
- The description of the preview is that of the board, on one line and cut at 200 characters,
  or else a sentence on its chain and its author: "A pedalboard of 4 pedals by Léa Martin, shared
  on Pedalboards."
- A path without a public board keeps the page of the site, with a 404 that robots leave out. A
  private board, a deleted one and the boards of a suspended member answer alike, as their API
  route does.
- The page keeps the headers of Pages, its security headers among them, and drops its `ETag`,
  which named the page before its tags changed. When D1 fails, the page of the site goes as it
  is: the site reads the board itself and shows its own error.
- `GET /api/boards/:slug` is public, sends `Cache-Control: no-store` and gives only the display
  name of the author, which the privacy page announces.

## Alternatives considered

- **Tags written by React alone**: the page would show them, but no robot would read them.
- **A Pages Function in the frontend**: it would serve the same page from Pages, but the frontend
  would take a `functions/` folder, a second runtime to test, and a request to the API for each
  view, where the Worker reads D1 at once.
- **Pages rendered at build time**: the boards change at any time and are made by the members, so
  no build can know them.
- **A page for robots only, chosen by their User-Agent**: robots name themselves in many ways, and
  serving them another page than the visitors is easy to break unseen.

## Consequences

- Each view of a public board runs the Worker once more, with one read of D1 and one read of the
  page from Pages: a few requests a day today, far under the 100,000 requests a day of the free
  plan.
- The Pages preview deployments, on `*.pages.dev`, show the tags of the site: only the production
  zone has the route.
- `pnpm dev` of the site serves `/b/*` itself, without the tags of the board; the tests of
  `src/board-page.test.js` cover them, in the Workers runtime, with a stand-in for Pages.
- ESLint of the core service knows `HTMLRewriter`, a global of the Workers runtime that the web
  workers lack.

| Figure | Before (`2ea37016`) | After |
| --- | --- | --- |
| Routes of the Worker in the zone | 2 | 3, with `pedalboards.issoufi.fr/b/*` |
| Link preview of a public board | the title and the text of the site | its name, and its description or its chain and author |
| Worker bundle, raw / gzipped | 3,183,742 / 665,021 B | 3,189,368 / 666,788 B |
| Tests of the core service, all passing | 724 | 793 |
