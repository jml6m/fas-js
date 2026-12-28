/**
 * CI gate: critical package.json fields must not silently change.
 *
 * package.json itself is intentionally mutable (version/dependency churn).
 * This script only enforces publish/security-critical fields.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, "..");
const __file = fileURLToPath(import.meta.url);

function toComparableString(value) {
  return typeof value === "string" ? value : JSON.stringify(value);
}

export function normalizeStringSet(value) {
  if (!Array.isArray(value)) return value;
  return [...new Set(value)].sort();
}

// The scripts that check or build the package, each written so that it can fail
const EXPECTED_SCRIPTS = {
  test: 'npm run check:package-scripts && npm run typecheck && npm run lint && npm run health:circular && npm run build && npm run check:security && c8 mocha --import=tsx --forbid-only --forbid-pending --require ./test/helpers/noExit.js "test/**/*.spec.js"',
  typecheck: "tsc --noEmit",
  lint: "eslint . --config eslint.config.js --max-warnings 0 && npm run lint:encoding",
  "lint:encoding": "node scripts/check-encoding.mjs",
  prebuild: "node scripts/prebuild.mjs",
  build: "tsup",
  postbuild: "node scripts/postbuild.mjs",
  "check:package-scripts": "node scripts/check-package-scripts.mjs",
  "check:guard-tests": "node scripts/check-guard-tests.mjs",
  "check:security": "node scripts/check-guard-tests.mjs && node scripts/check-public-api.mjs && node scripts/check-npm-pack.mjs && npm run check:published-imports",
  "check:published-imports": "depcruise --config .dependency-cruiser.lib.cjs lib/index.js lib/index.cjs lib/bundle.js lib/index.d.ts lib/index.d.cts",
  "health:circular": "depcruise src",
  "health:dead": "knip",
  "health:dead:strict": "knip --production --strict",
  "format:check": "prettier --check .",
  "audit:ci": "npm audit --audit-level=high",
  "docs:lint": 'markdownlint-cli2 "**/*.md"',
  "docs:agent-length": "node scripts/check-agent-file-length.mjs",
  prepublishOnly: "npm run build && npm test",
};

// Nothing runs on the machine of whoever installs the package
const ABSENT_SCRIPTS = ["preinstall", "install", "postinstall"];

// The entry points, complete: a second one, or a condition added to one, is public API.
// Each format has its own types: TypeScript reads index.d.ts as an ES module, which CommonJS can't import.
// Node takes module-sync, the first match, for `import` and `require` alike, so a program never loads the
// library twice. import and require are for tools that don't know module-sync.
const EXPECTED_EXPORTS = {
  ".": {
    "module-sync": { types: "./lib/index.d.ts", default: "./lib/index.js" },
    import: { types: "./lib/index.d.ts", default: "./lib/index.js" },
    require: { types: "./lib/index.d.cts", default: "./lib/index.cjs" },
  },
};

// A bundler may leave out what is imported and not used, except the browser file, which sets a global
const EXPECTED_SIDE_EFFECTS = ["./lib/bundle.js"];

// npm reads one entry of this field, `bin`, and would install a command for each file in that folder
const EXPECTED_DIRECTORIES = { lib: "lib", test: "test" };

const EXPECTED_FILES = normalizeStringSet(["lib/index.js", "lib/index.cjs", "lib/index.d.ts", "lib/index.d.cts", "lib/bundle.js"]);

// Every field package.json may have. The others are refused: dependencies of any kind, because whoever
// installs the package gets nothing else with it, but also bin, browser and imports.
const KNOWN_FIELDS = new Set([
  "name",
  "version",
  "type",
  "description",
  "repository",
  "homepage",
  "bugs",
  "author",
  "license",
  "keywords",
  "engines",
  "main",
  "types",
  "module",
  "exports",
  "sideEffects",
  "directories",
  "files",
  "scripts",
  "devDependencies",
  "overrides",
  "allowScripts",
]);

// One released version, and no range, tag, address or prerelease
const EXACT_VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/** Every entry that is not one exact version. package.json then says what is installed; which version that is, is not checked. */
export function inexactVersions(pkg) {
  return ["devDependencies", "overrides"].flatMap((field) =>
    Object.entries(pkg?.[field] ?? {})
      .filter(([, version]) => typeof version !== "string" || !EXACT_VERSION.test(version))
      .map(([name, version]) => ({ field: `${field}.${name}`, version }))
  );
}

export function validatePackageJson(pkg) {
  const checks = [
    ...Object.entries(EXPECTED_SCRIPTS).map(([name, expected]) => ({ field: `scripts.${name}`, actual: pkg?.scripts?.[name], expected })),
    ...ABSENT_SCRIPTS.map((name) => ({ field: `scripts.${name}`, actual: pkg?.scripts?.[name], expected: undefined })),
    { field: "exports", actual: pkg?.exports, expected: EXPECTED_EXPORTS },
    { field: "sideEffects", actual: pkg?.sideEffects, expected: EXPECTED_SIDE_EFFECTS },
    { field: "directories", actual: pkg?.directories, expected: EXPECTED_DIRECTORIES },
    { field: "main", actual: pkg?.main, expected: "./lib/index.cjs" },
    { field: "module", actual: pkg?.module, expected: "./lib/index.js" },
    { field: "types", actual: pkg?.types, expected: "./lib/index.d.ts" },
    { field: "files", actual: normalizeStringSet(pkg?.files), expected: EXPECTED_FILES },
    ...Object.keys(pkg ?? {})
      .filter((field) => !KNOWN_FIELDS.has(field))
      .map((field) => ({ field, actual: pkg[field], expected: undefined })),
  ];

  return checks.filter(({ actual, expected }) => {
    return toComparableString(actual) !== toComparableString(expected);
  });
}

function readPackageJson() {
  return JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
}

export function runCheck({ pkg = readPackageJson(), log = console.log, error = console.error, exit = process.exit } = {}) {
  const failures = validatePackageJson(pkg);
  const inexact = inexactVersions(pkg);

  for (const { field, actual, expected } of failures) {
    const actualStr = toComparableString(actual);
    const expectedStr = toComparableString(expected);
    error(`[check-package-scripts] MISMATCH in ${field}`);
    error(`  expected: ${expectedStr}`);
    error(`  actual:   ${actualStr}`);
  }

  for (const { field, version } of inexact) {
    error(`[check-package-scripts] ${field} is ${toComparableString(version)}. Write one exact version, like 1.2.3, in package.json.`);
  }

  if (failures.length > 0) {
    error("\n[check-package-scripts] FAIL — update scripts/check-package-scripts.mjs together with package.json");
  }
  if (failures.length > 0 || inexact.length > 0) {
    exit(1);
    return;
  }

  log("[check-package-scripts] OK — critical package.json fields match expected values, and every version is exact");
  exit(0);
}

const invokedAsScript = typeof process.argv[1] === "string" && resolve(process.argv[1]) === __file;
if (invokedAsScript) {
  runCheck();
}
