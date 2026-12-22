# Commit messages

Every commit follows [Conventional Commits](https://www.conventionalcommits.org/) and names its
ticket in a `Refs: PEDAL-<number>` trailer, in the last paragraph of the message, next to
`Co-Authored-By`:

```text
feat(cms): add the pedal editor

Lets the user add, move and remove the pedals of a pedalboard.

Refs: PEDAL-47
Co-Authored-By: Claude <noreply@anthropic.com>
```

- [`commitlint.config.mjs`](../../commitlint.config.mjs) extends `@commitlint/config-conventional`, so
  the header and the body lines stay within 100 characters, and adds the `ticket-reference-exists`
  rule of [`tools/commit-messages`](../../tools/commit-messages). Older commits, where a blank line
  follows `Refs:`, still pass.
- Merge commits, `fixup!` and `squash!` commits, the commits signed off by a bot such as
  Dependabot and the release commits (`chore(master): release 1.2.0`) need no reference.
- `pnpm install` turns on two [husky](https://typicode.github.io/husky/) hooks, in
  [`.husky`](../../.husky):
  - `prepare-commit-msg` adds `Refs: <branch>` on a ticket branch, such as `PEDAL-47`, unless the
    message has a `Refs:` line already or is a merge or `fixup!` commit;
  - `commit-msg` runs commitlint and refuses a message that breaks the rules.
- On another branch, or on a detached HEAD during a rebase, write the trailer yourself.
  `git commit --no-verify` skips the `commit-msg` check, but the CI still checks the commits.
- The [commit messages workflow](../../.github/workflows/commit-messages.yml) checks every commit of a
  pull request and its title, which needs no reference since the body says `Closes #<number>`.
- Check a message by hand with `printf 'feat: x\n\nRefs: PEDAL-47\n' | pnpm exec commitlint`.

## Workflow

The [commit messages workflow](../../.github/workflows/commit-messages.yml) runs for every pull request
to `master`, and again when its title changes. Its job, Commit messages:

1. installs only the tools of the workspace root, without a pnpm cache:
   `pnpm install --frozen-lockfile --filter pedalboards`;
2. runs `pnpm test:commit-messages`;
3. runs commitlint on the commits of the pull request, then on its title, except for the pull
   requests of bots, such as Dependabot's `Bump x from 1 to 2`, whose commits pass as commits of
   a bot.
