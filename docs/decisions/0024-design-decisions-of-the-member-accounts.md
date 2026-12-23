# 0024. Design decisions of the member accounts

- Date: 2026-12-23, for decisions of 2026-12-06
- Status: Accepted
- Completes: [0017](0017-member-accounts-and-plugin-authors.md)

## Context

- The screens of the accounts ([0017](0017-member-accounts-and-plugin-authors.md)) left questions
  open. The sessions that built them asked, and the designer answered on 6 December 2026, each
  answer under a code: P2, E2, C3. The comments of the code cite these codes.
- The answers were kept in `docs/design/accounts/README.md`, a file of the design package. The
  design now lives only in the mockups and the design system of the project, outside the
  repository, and `docs/design/` is removed
  ([#443](https://github.com/AIssoufi/pedalboards/issues/443)).
- The mockups show what each screen looks like, not why, nor what the API does behind it.

## Decision

The codes stay as they were. "The contact address" is the one of the site, `CONTACT_EMAIL`.

### Members

- **P2, a suspended member** gets no page of their own. `/signin` shows "This account is
  suspended. To know why or to ask for it back, write to" and the contact address. The code
  `ACCOUNT_SUSPENDED` comes in `?error=`, and in the `403` of the API
  ([Sign-in, sessions and roles](../../pedalboards-core-service/docs/sign-in.md)).
- **P3, avatars**: every avatar shows the initials of the member, never a photo of GitHub or
  Google, and the settings do not say where a picture comes from. Loading the photo would send the
  IP address of the visitors to these companies, and the content security policy blocks it. The
  address of the picture, which [0017](0017-member-accounts-and-plugin-authors.md) lists among the
  data, stays in the database until [#460](https://github.com/AIssoufi/pedalboards/issues/460).
- **P4, no display name**: a member without a display name is named nowhere in public, and their
  email address never replaces the name. Making a board public also offers to set a display name,
  which stays optional.
- **P9, the window of P4** opens only for a member without a display name who switches a board to
  Public: "Sign your public board?", an optional field "Display name", the line "Without a name,
  the board shows no author.", then "Make it public" and "Cancel". A member who has a name
  switches in one click.
- **P6, disconnecting a GitHub or Google account** keeps its check of a recent sign-in. The message
  reads "For your safety, disconnecting needs a recent sign-in.", with a "Sign in again" button
  that comes back to Sign-in methods
  ([Sign-in, sessions and roles](../../pedalboards-core-service/docs/sign-in.md)).

### Hidden boards and suspensions

- **P8, hiding a public board**: on its page, the signed-in owner gets "Hide this board" (its
  place: C3), with a required reason. The board then answers `404` to everyone else. The owner
  still sees it, under the banner "Hidden from the public:" and the reason, with "Show it again",
  which sends the restoration email. On My pedalboards, the card of the author reads "Hidden by
  the owner", without the Public toggle, with the reason and the contact address. Hiding and
  showing again each send the email of E2 and go in the log of the owner's decisions
  ([Review and moderation](../../pedalboards-core-service/docs/review-and-moderation.md),
  [Reports](../development/reports.md)).
- **C3, where the owner hides a board**: no banner on a board that is shown, as it would be on
  every public board that the owner opens. The owner sees "Hide this board", a discreet red
  button, where everyone else sees "Report this board", under "About this board". It opens a
  window: "Hide this board?", "Everyone else will find no page at its link. Its author gets an
  email with your reason and the address to appeal.", the field "Reason, sent to the author", then
  "Hide this board" and "Cancel". "Suspend" in the admin follows it, with "Reason, sent to the
  member".
- **P11, finding the hidden boards**: a page "Hidden boards" in the sidebar of the admin, under
  Members, lists every board that the owner hid, the last hidden first: its name, author, reason
  and day, and "Open", a link to `/b/:slug` on the site, where "Show it again" is. An empty list
  reads "No board is hidden.". A board shown again leaves the list
  ([admin panel](../../pedalboards-cms/README.md),
  [admin routes](../../pedalboards-core-service/docs/admin-routes.md)).
- **E2, emails of a sanction**: suspending a member or hiding a board sends an email with the
  reason and the contact address to appeal. "Suspend" asks for a required reason. Restoring sends
  an email too. Removing the author role sends none
  ([Emails](../../pedalboards-core-service/docs/emails.md)).
- **C4, a hidden board on My pedalboards** keeps the red of the error tokens: it is a sanction,
  marked as a suspension is. "Hidden by the owner" takes the place of the Private / Public pill, at
  its size. The name of every card keeps one line, cut with an ellipsis, and shows whole on hover.
- **C5, the line under that name**: on every card, the line of the pedal count and the last change
  ("No pedal, updated today") keeps one line too, cut with an ellipsis, and shows whole on hover.

### Other lines

- **C1**: the pedals of a shared board open the page of their plugin.
- **The name of the owner** is written "Issoufi ADAM", with the initials "IA".

The other codes of the same list have their home elsewhere:

| Code | Subject | Home |
| --- | --- | --- |
| P1, P10 | Reporting a public board or a plugin | [Reports](../development/reports.md) |
| P5 | The owner cannot delete their account | [Member routes](../../pedalboards-core-service/docs/member-routes.md) |
| P7 | Limits of the boards, favourites and proposals | [Member routes](../../pedalboards-core-service/docs/member-routes.md), [0017](0017-member-accounts-and-plugin-authors.md) |
| E1 | Look of the emails | [Emails](../../pedalboards-core-service/docs/emails.md) |
| C2 | The author space of a plain member | [Admin panel](../../pedalboards-cms/README.md) |

## Alternatives considered

- **Leave the answers in `docs/design/`**: a folder that looks like the design, beside the real
  one, is read as the design. Its screens had gone stale.
- **Repeat each answer in the comments that cite it**: the same decision serves both apps and the
  API, and the copies would drift apart.
- **Edit the comments of the migrations** that cite the old file: they are applied, and an applied
  migration stays as it ran.

## Consequences

- A comment of the code cites a code and this record: "decision 0024, P8".
- Three applied migrations of the core service still cite `docs/design/accounts/README.md`, which
  git keeps in its history. Read this record in its place:
  - `0008_hide_boards.sql`: P8;
  - `0009_record_sign_in_method.sql`: P6;
  - `0011_record_suspension_reason.sql`: E2.
- A later change to one of these decisions gets a record of its own, which says what it replaces.
