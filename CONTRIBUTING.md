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

```bash
npm ci
npm test            # the full chain: typecheck, lint, build, guard checks, tests with coverage
npm run docs:lint   # markdownlint, if you touched Markdown
```

## PR conventions

- The PR description has a line starting with `Closes #N`, or `Relates to #N` if the PR does only
  part of the issue. The issue must be open.
- One PR can handle multiple issues
- Don't bump the version in `package.json`. That happens in the release.
