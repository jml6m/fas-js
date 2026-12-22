# Agent guidance

Project-facing guidance for coding agents and reviewers. Contribution flow (issues, target branch,
PR conventions) is in [CONTRIBUTING.md](CONTRIBUTING.md). Keep this file under 9,000 characters
(enforced by [`scripts/check-agent-file-length.mjs`](scripts/check-agent-file-length.mjs)).

Before naming the next pull request, read `blockedBy` on the issue it closes. "A is blocked by B"
means B lands first. The rule is in [CONTRIBUTING.md](CONTRIBUTING.md#issue-order). A comment that
names a different order is stale until the link matches it. A blocked issue is not next.

## Build & test

```bash
npm ci
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint src/
npm run docs:lint    # markdownlint
npm run docs:agent-length  # AGENTS/CLAUDE char cap
npm run build        # tsup → lib/
npm test             # typecheck + lint + build + check:security + c8 mocha
npm run health:dead  # knip (unused files fatal; unused exports warn)
```

- Coverage floor: **90%**. Policy in [`coverage-policy.md`](coverage-policy.md).
- Guard scripts under `scripts/check-*.mjs` must have a matching `test/check-*.spec.js`
  (`check:security`).
- Code style is in [style-guide.md](style-guide.md): a named function is a function declaration,
  an export states its return type, and constant values live in `src/constants/` (read
  [Constants](style-guide.md#constants) before adding or using one). ESLint and the compiler
  enforce every rule there, and there are no `eslint-disable` comments: fix the finding, or change
  the rule in `eslint.config.js`.
- Single Mocha file: `cross-env NODE_OPTIONS=--import=tsx npx mocha "test/foo.spec.js"`.
- Don't change `version` in `package.json`.

## Architecture

- Public API: `createFSA`, `simulateFSA`, `stepOnceFSA` from [`src/modules.ts`](src/modules.ts),
  plus the type `TransitionInput`.
- Regular core: `src/automata/`, `src/components/`, `src/engine/` (`Simulators.ts` indexes
  `DFASimulators` and `NFASimulators`), `src/languages/`, `src/utils/`.
- **Do not** change the public API surface. That is a major-version decision for the maintainer.

## Locked files

[`.github/PROTECTED_FILES.json`](.github/PROTECTED_FILES.json) lists the critical pieces of the
solution. The `lock-files` check flags edits to them; they need the maintainer's sign-off. Locking
is path-only: it doesn't lock a file's importers. New files are open by default.

## Docs conventions

- In-repo paths in Markdown are clickable links. Link rather than duplicate.
- Markdownlint owns `.md` formatting (Prettier does not). AGENTS/CLAUDE are length-capped, not
  format-linted.
- Every `.md` file must be listed in [`.github/docs-policy.yml`](.github/docs-policy.yml); the
  `docs-policy` check fails a PR that adds an unlisted one. Put one-off notes in the PR or issue.
