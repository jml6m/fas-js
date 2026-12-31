# Agent guidance

Project-facing guidance for coding agents and reviewers. Contribution flow (issues, target branch,
PR conventions) is in [CONTRIBUTING.md](CONTRIBUTING.md). The length of this file is capped, by
[`scripts/check-agent-file-length.mjs`](scripts/check-agent-file-length.mjs).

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
npm run health:dead  # knip: nothing is unused, and nothing in src/ is used by tests only
npm run audit:ci     # known high and critical advisories
```

- **`npm test` is the library gate.** It runs, in order: `check:package-scripts`, `typecheck`, `lint`,
  `health:circular` (`src/` has no import cycle and imports only `src/`), `build`, `check:security`
  (guard-test pairing, public API, npm pack, and that the published files import nothing), then Mocha
  with coverage. CI runs it on the development version and the lowest supported version of Node, and
  a release runs it again. The format check, the audit, the dead-code check and the docs checks run
  beside it.
- `nvm use` and `fnm use` read the Node version for development from [`.nvmrc`](.nvmrc).
- Two commands are run by hand only. `npm run git:reset` deletes every uncommitted change and every
  untracked file that Git doesn't ignore. `npm run npm:reinstall` deletes `node_modules` and
  `package-lock.json`, then installs again: the tools at the versions in `package.json`, and what they
  bring along at its newest allowed version.
- Coverage has a floor. Policy in [`coverage-policy.md`](coverage-policy.md).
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
- Rules that hold for any input are tested with generated input, in
  [`test/generated-input.spec.js`](test/generated-input.spec.js). What it finds gets a test of its own as well.
- Single Mocha file: `npx mocha --import=tsx "test/foo.spec.js"`.
- Don't change `version` in `package.json`.

## Dependencies

- **The library has none.** `src/` imports only `src/`, no package and no Node.js built-in
  (`health:circular`). The published files import nothing (`check:published-imports`), and
  `package.json` can't declare a runtime dependency (`check:package-scripts`).
- `health:circular` fails on an import cycle, on an import that can't be resolved, and on an import
  from outside `src/`. A lazy `import()` counts like any other. Every rule is in
  [`.dependency-cruiser.cjs`](.dependency-cruiser.cjs).
- **Tools are held in place:** exact versions, no brand-new ones, and install scripts approved by name.
  Read [dependency-policy.md](dependency-policy.md) before you add or upgrade one.

## Shared values

A value that more than one file needs, such as a version, a limit or a wait time, is written in one
place, its home:

| Value | Home |
| --- | --- |
| Node version for development, CI and releases | [`.nvmrc`](.nvmrc) |
| Lowest supported Node version | `engines` in [`package.json`](package.json) |
| Lowest npm version for development | `devEngines` in [`package.json`](package.json) |
| npm version in the workflows | `packageManager` in [`package.json`](package.json) |
| Version of a development tool | `devDependencies` in [`package.json`](package.json) |
| Age a new package version must have | `min-release-age` in [`.npmrc`](.npmrc) |
| Coverage floor | [`.c8rc.json`](.c8rc.json) |
| Language version | `target` in [`tsconfig.json`](tsconfig.json) |
| Length of the agent files | [`scripts/check-agent-file-length.mjs`](scripts/check-agent-file-length.mjs) |

When your work involves one of these values:

1. **Read it from its home.** Workflows and scripts look it up. Markdown, templates and comments link to
   the home or name it, without the value.
2. **A copy needs a test.** Only where a tool can't read the home, write the value again and compare the
   two in [`test/shared-values.spec.js`](test/shared-values.spec.js).
3. **A new shared value gets a home** and a row in this table.

The pinned commits of GitHub actions are repeated in each workflow: Dependabot updates them together.
Constants in `src/` have [their own rules](style-guide.md#constants).

## Architecture

- Public API: `createFSA`, `simulateFSA`, `stepOnceFSA` from [`src/modules.ts`](src/modules.ts).
  No type is exported.
- `src/public/` is where a call from outside enters: one file for each public function, and nothing else.
  It checks what the caller passes in with [`src/input/checks.ts`](src/input/checks.ts), then calls the
  code behind it, which trusts its types. Nothing else in `src/` calls a public function or uses these
  checks (`health:circular`).
- Regular core: `src/automata/`, `src/components/`, `src/engine/` (`Simulators.ts` indexes
  `DFASimulators` and `NFASimulators`), `src/utils/`.
- A machine is stored and run as numbers. `src/core/` knows only those: how the transitions are
  stored, and how a machine reads a symbol. [`NumberedMachine.ts`](src/automata/NumberedMachine.ts)
  is the only place that translates between names and numbers. Two import rules keep it that way
  (`health:circular`).
- `FSA` is the abstract base class of `DFA` and `NFA`, and neither extends the other. `buildFSA` checks
  the names in a definition, `DFA` and `NFA` apply their own rule for transitions and build a
  `NumberedMachine`, and `FSA` holds it. Each rule is checked in one place, so the constructors trust their input.
- Two types stand for a machine, and a parameter of each has the same name everywhere:
  - `fsa: FSA`, whichever kind it is. `DFA` or `NFA` only where it has to be that kind.
  - `machine: NumberedMachine` in the code that runs one kind, such as `simulateDFA` and `stepOnceDFA`.
- Code in `src/` is there because a public function uses it. What a later version needs arrives with
  that version (`health:dead`).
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
