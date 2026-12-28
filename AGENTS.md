# Agent guidance

Project-facing guidance for coding agents and reviewers. Contribution flow (issues, target branch,
PR conventions) is in [CONTRIBUTING.md](CONTRIBUTING.md). Keep this file under 9,000 characters
(enforced by [`scripts/check-agent-file-length.mjs`](scripts/check-agent-file-length.mjs)).

## Build & test

```bash
npm ci
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint, then the UTF-8 and LF check (lint:encoding)
npm run format       # Prettier; format:check is the CI check
npm run docs:lint    # markdownlint
npm run docs:agent-length  # AGENTS/CLAUDE char cap
npm run build        # tsup → lib/
npm test             # the library gate, below
npm run health:dead  # knip (unused files, exports, types and dependencies)
npm run audit:ci     # known high and critical advisories
```

- **`npm test` is the library gate.** It runs, in order: `check:package-scripts`, `typecheck`, `lint`,
  `health:circular` (`src/` has no import cycle and imports only `src/`), `build`, `check:security`
  (guard-test pairing, public API, npm pack, and that the published files import nothing), then Mocha
  with coverage. CI runs it on every supported Node version, and a release runs it again. The format
  check, the audit, the dead-code check and the docs checks run beside it.
- The Node version for development, CI and releases is set in [`.nvmrc`](.nvmrc) (`nvm use` and
  `fnm use` read it). Workflows read that file and state no version of their own, except the list of
  tested versions in `ci.yml`. They install one exact npm version, the same in every job.
- Two commands are run by hand only. `npm run git:reset` deletes every uncommitted change and every
  untracked file that Git doesn't ignore. `npm run npm:reinstall` deletes `node_modules` and
  `package-lock.json`, then installs again: the tools at the versions in `package.json`, and what they
  bring along at its newest allowed version.
- Coverage floor: **90%**. Policy in [`coverage-policy.md`](coverage-policy.md).
- Guard scripts under `scripts/check-*.mjs` must have a matching `test/check-*.spec.js`
  (`check:security`).
- Code style is in [style-guide.md](style-guide.md): a named function is a function declaration,
  an export states its return type, and constant values live in `src/constants/` (read
  [Constants](style-guide.md#constants) before adding or using one). ESLint and the compiler
  enforce every rule there, and no comment switches a check off (`eslint-disable`,
  `@ts-expect-error`, `prettier-ignore`): fix the finding, or change the rule in its configuration.
- Test cases kept in files: the files are the only list of the cases, the tests are generated from
  them, and a case without one of its files is an error. Each kind of data has its own folder. Load
  them with [`fixtureNames()`](test/helpers/fixtureNames.js), as `test/digraph.spec.js` does.
- Single Mocha file: `npx mocha --import=tsx "test/foo.spec.js"`.
- Don't change `version` in `package.json`.

## Dependencies

- **The library has none.** `src/` imports only `src/`, no package and no Node.js built-in
  (`health:circular`). The published files import nothing (`check:published-imports`), and
  `package.json` can't declare a runtime dependency (`check:package-scripts`).
- `health:circular` fails on an import cycle, on an import that can't be resolved, and on an import
  from outside `src/`. A lazy `import()` counts like any other. Every rule is in
  [`.dependency-cruiser.cjs`](.dependency-cruiser.cjs).
- **Tools are held in place:** exact versions, at least 7 days old, with install scripts approved by
  name. How to add or upgrade one: [Development tools](CONTRIBUTING.md#development-tools).

## Architecture

- Public API: `createFSA`, `simulateFSA`, `stepOnceFSA` from [`src/modules.ts`](src/modules.ts).
  No type is exported.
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
