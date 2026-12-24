# 0026. The code under the PolyForm Strict License

- Date: 2026-12-24, for a decision of the owner of 2026-12-22
- Status: Accepted

## Context

- The repository is public, so that anybody can read how the site is built. It had no licence file.
  Three `package.json` files, those of the root, the core service and the tools, said `ISC`, the
  value that `npm init` writes by default. Those of the frontend and the CMS said nothing.
- ISC lets anybody copy the code, change it and sell it. The owner never chose that. He decided
  that anybody may download the project and run it locally, and that nobody may copy the code or
  sell it ([#458](https://github.com/AIssoufi/pedalboards/issues/458)).
- The repository also holds what is not his: the pictures and the texts of the plugins.

## Decision

- The code and the documentation are under the
  [PolyForm Strict License 1.0.0](https://polyformproject.org/licenses/strict/1.0.0). It allows any
  noncommercial use, and neither distributing the software nor making changes or new works based on
  it.
- [`LICENSE.md`](../../LICENSE.md) holds its official text word for word. The copyright line and
  what the licence does not cover stand above it, apart from it: a changed text would no longer be
  this licence.
- Every `package.json` of the workspace points to that one file: `SEE LICENSE IN LICENSE.md` at the
  root, `SEE LICENSE IN ../LICENSE.md` in the packages. The SPDX list has no identifier for this
  licence, and this is the form that npm documents for such a case.
- The licence claims nothing of others. The pictures and the texts of the plugins stay the property
  of MOD Devices and of their authors, and the dependencies keep their own licences.

## Alternatives considered

- **Keep ISC**: it allows everything that the owner refuses, resale included.
- **PolyForm Noncommercial 1.0.0**: it has an SPDX identifier and forbids the sale, but it allows
  anybody to change the code and to distribute copies of it for a noncommercial purpose.
- **No licence, or `UNLICENSED`**: without a licence, nobody has a clear right to run the project,
  which the owner wants to allow.
- **A text written for the project**: nobody would know it, and no lawyer would have read it.

## Consequences

- The project is not open source: its code can be read, not reused.
- What was published before this decision stays under the licence it had. Whoever took the code of a
  package that said `ISC` keeps the rights that ISC gave them on that version. The history of git is
  not rewritten.
- The [terms of GitHub](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#5-license-grant-to-other-users)
  still let its users view a public repository and fork it on GitHub, whatever its licence says.
  Only a private repository would prevent it.
- A new package of the workspace takes the same `license` line.
