# Dependency policy

fas-js has no runtime dependencies, and `npm test` fails when one is added. The tools that build and
test it are in `devDependencies`. This page is about those tools.

## Add or upgrade a tool

Name its version:

```bash
npm install --save-dev <package>@<version>
```

- **One exact version,** also in `overrides`. npm writes it that way, and `npm test` fails on a range
  or a tag. `npm update` doesn't move these packages.
- **Old enough.** npm refuses a version that is younger than `min-release-age` in [`.npmrc`](.npmrc)
  (in days), because a harmful release is usually found soon. Dependabot follows the same setting. Only a
  fix for a high or critical advisory doesn't wait: add `--min-release-age-exclude=<package>` to that
  one command.
- **Install scripts are approved by name,** in `allowScripts` in `package.json`. Without an entry the
  installation fails. Say in the pull request why the script is needed.
- **A tool that nothing uses is removed:** `npm run health:dead` fails on it.

An old npm doesn't know some of these settings. In this repository, `npm install`, `npm ci` and `npm run`
stop when npm or Node is older than `devEngines` in [`package.json`](package.json) allows. The workflows
install the exact npm version in `packageManager`.

## Overrides

An entry in `overrides` is temporary. It goes when the tool that needs it asks for a fixed version
itself. The pull request that updates versions for a release checks each entry.

Known advisories: [Dependency advisories](CONTRIBUTING.md#dependency-advisories).
