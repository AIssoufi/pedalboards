# Emails

Resend sends every email of the API from `EMAIL_FROM` ([`src/email.js`](../src/email.js)): the
sign-in link ([Sign-in, sessions and roles](sign-in.md)) and the notices of the accounts:

- a decision on a proposal, to its author, with the note of the owner and a link to the plugin,
  the proposal or the plugins of the author;
- the author role that the owner gives on the members page. Removing it sends none;
- the suspension of a member, with the reason of the owner and the address to contest it, and
  their restoration;
- the hiding of a public board and its return;
- the deletion of an account, to its former address.

Each notice is short, in the light colors of the site, with a text version and no image. They need
`RESEND_API_KEY` and `EMAIL_FROM` only, and a failure to send one is logged without the address:
the decision, the change or the deletion stays. The local API writes them to the console
of `wrangler dev`.
