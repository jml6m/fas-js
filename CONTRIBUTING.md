# Contributing to fas-js

fas-js is maintained by one person. Issues and pull requests are welcome, and response times are
best-effort.

Security reports go through [SECURITY.md](SECURITY.md).

## Before you open a PR

Open an issue first (except for small things like typos or minor code changes), so the design is agreed before code is written.
Use the templates under [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/). Target the current release integration branch (`chore/vX.Y-*`), not the default branch. In general it is better to focus on issues already in the backlog because those have been cleared by the maintainers as a future goal.

## Contributing from a fork

- **Branch.** Fork the repository, branch from the current release integration branch (or default branch if no current release) and open the
  PR against it.
- **CI and edits.** CI on a first contribution runs after a maintainer approves it. Leave "Allow
  edits from maintainers" checked.
- **Review.** A maintainer reviews and approves every PR into the integration branch before it
  merges, as time allows; there is no fixed response time.
- Don't open a PR you don't plan to see through.

## Local gates

Use the Node version in [`.nvmrc`](.nvmrc)

```bash
npm ci
npm test            # the full chain: typecheck, lint, build, guard checks, tests with coverage
npm run format      # Prettier; CI fails on an unformatted file
npm run docs:lint   # markdownlint, if you touched Markdown
```

## Development tools

fas-js has no runtime dependencies, and `npm test` fails when one is added. The tools that build and
test it are in `devDependencies`. To add or upgrade one, name its version:

```bash
npm install --save-dev <package>@<version>
```

- **One exact version,** also in `overrides`. npm writes it that way, and `npm test` fails on a range
  or a tag. `npm update` doesn't move these packages.
- **At least 7 days old.** npm refuses a younger one, because a harmful release is usually found within
  days. Only a fix for a high or critical advisory doesn't wait: add `--min-release-age-exclude=<package>`
  to that one command.
- **Install scripts are approved by name,** in `allowScripts` in `package.json`. Without an entry the
  installation fails. Say in the pull request why the script is needed.
- **An override is temporary.** It goes when the tool that needs it asks for a fixed version itself.
- **A tool that nothing uses is removed:** `npm run health:dead` fails on it.

These settings are in [`.npmrc`](.npmrc), and an old npm ignores some of them. Use the npm that comes
with the Node version in [`.nvmrc`](.nvmrc). The workflows install one exact npm version.

## Dependency advisories

A known advisory in an installed package concerns the tools that build and test the library, not the
people who install it.

- **High and critical** advisories fail every pull request and every release (`npm run audit:ci`).
- **Lower** ones are reviewed once per release, in the pull request that updates versions for it. A
  fix inside a tool's current major version is taken. A fix that needs a new major version gets its
  own issue. The same pull request checks whether each entry in `overrides` is still needed.
- **In public**, name an advisory only when it is already published and affects development tools
  only. Report anything that could affect users of the package privately, as
  [SECURITY.md](SECURITY.md) describes.

## PR conventions

- The PR description has a line starting with `Closes #N`, or `Relates to #N` if the PR does only
  part of the issue. The issue must be open.
- One PR can handle multiple issues
- Don't bump the version in `package.json`. That happens in the release.
