# Review and moderation

## Review of the proposals

- The automatic checks of an open proposal look at what the site holds at review time: the
  controls (a name, and a default between min and max), the id (free for a new plugin, still on
  the site for changes), for changes the member credited with the plugin, and the type and size of
  the proposed picture. Each check is `pass`, `fail` or `none`; the admin writes its sentence.
- Approving copies the proposed picture under the plugin first, then writes, in one D1 batch, the
  proposal, the plugin credited to its author, the `author` role on a first approval, and their
  rows of the log. When the batch fails, or meets a change made in between (a plugin that took the
  id, a plugin credited to someone else, a new version of the proposal), the former picture comes
  back and nothing else changes. Then the private picture goes.
- The copies of the proposed picture, which the browser of the admin makes when approving, go
  under the plugin with it, checked as those of the [plugin form](admin-routes.md#plugin-form),
  and `screenshotCopies` takes their addresses; the former copies come back with the former
  picture. An approval without copies, from Safari for one, empties `screenshotCopies`. Copies
  sent with another decision, or for a proposal without a picture, answer `400`
  ([decision 0021](../../docs/decisions/0021-copies-of-the-uploaded-images-made-in-the-browser.md)).

## Suspended members

- The open proposals of a suspended member are paused: they leave the queue and its counts, and a
  decision on them answers `409` until the owner restores the account. Suspending a member also
  ends their sessions.

## Log of the admin

- The `admin_log` table keeps every decision, every change of a role or a status, and every
  public board hidden or shown again, with the owner, the member, the proposal, the plugin and the
  board, but no note and no reason. Triggers refuse to change or delete a row; deleting an account
  or a board only forgets it in the log.

## Hidden boards

- The owner hides a public pedalboard from its page on the site (#334,
  [decision 0024](../../docs/decisions/0024-design-decisions-of-the-member-accounts.md), P8). It
  then answers `404` to everyone else, its link preview included, and leaves the other boards of
  its author. The reason stays on the board, which keeps its visibility: showing it again makes it
  public as it was.
- Its author still lists it, with `isHidden` and the reason, and may rename or delete it, but its
  visibility answers `409` until the owner shows it again.
- Hiding and showing again each write a row of the log and send the author an email: the reason
  and the address to appeal, or the link of the board. A change to the state that the board
  already has sends nothing. The owner never hides one of their own boards: they make it private.
