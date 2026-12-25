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

// Whoever installs the package gets nothing else with it, and nothing runs on their machine
const ABSENT_FIELDS = ["dependencies", "peerDependencies", "optionalDependencies"];
const ABSENT_SCRIPTS = ["preinstall", "install", "postinstall"];

const EXPECTED_FILES = normalizeStringSet(["lib/index.js", "lib/index.cjs", "lib/index.d.ts", "lib/index.d.cts", "lib/bundle.js"]);

export function validatePackageJson(pkg) {
  const checks = [
    {
      field: "scripts.test",
      actual: pkg?.scripts?.test,
      expected:
        'npm run check:package-scripts && npm run typecheck && npm run lint && npm run health:circular && npm run build && npm run check:security && cross-env NODE_OPTIONS=--import=tsx c8 mocha "test/**/*.spec.js"',
    },
    {
      field: "scripts.lint",
      actual: pkg?.scripts?.lint,
      expected: "eslint src --max-warnings 0 && npm run lint:encoding",
    },
    {
      field: 'scripts["lint:encoding"]',
      actual: pkg?.scripts?.["lint:encoding"],
      expected: "node scripts/check-encoding.mjs",
    },
    {
      field: "scripts.build",
      actual: pkg?.scripts?.build,
      expected: "tsup",
    },
    {
      field: 'scripts["check:package-scripts"]',
      actual: pkg?.scripts?.["check:package-scripts"],
      expected: "node scripts/check-package-scripts.mjs",
    },
    {
      field: 'scripts["check:guard-tests"]',
      actual: pkg?.scripts?.["check:guard-tests"],
      expected: "node scripts/check-guard-tests.mjs",
    },
    {
      field: 'scripts["check:security"]',
      actual: pkg?.scripts?.["check:security"],
      expected: "node scripts/check-guard-tests.mjs && node scripts/check-public-api.mjs && node scripts/check-npm-pack.mjs && npm run check:published-imports",
    },
    {
      field: 'scripts["check:published-imports"]',
      actual: pkg?.scripts?.["check:published-imports"],
      expected: "depcruise --config .dependency-cruiser.lib.cjs lib/index.js lib/index.cjs lib/bundle.js lib/index.d.ts lib/index.d.cts",
    },
    {
      field: 'scripts["health:circular"]',
      actual: pkg?.scripts?.["health:circular"],
      expected: "depcruise src",
    },
    {
      field: "scripts.prepublishOnly",
      actual: pkg?.scripts?.prepublishOnly,
      expected: "npm run build && npm test",
    },
    {
      field: 'exports["."].types',
      actual: pkg?.exports?.["."]?.types,
      expected: "./lib/index.d.ts",
    },
    {
      field: 'exports["."].import',
      actual: pkg?.exports?.["."]?.import,
      expected: "./lib/index.js",
    },
    {
      field: 'exports["."].require',
      actual: pkg?.exports?.["."]?.require,
      expected: "./lib/index.cjs",
    },
    {
      field: 'exports["./bundle"].default',
      actual: pkg?.exports?.["./bundle"]?.default,
      expected: "./lib/bundle.js",
    },
    {
      field: "main",
      actual: pkg?.main,
      expected: "./lib/index.cjs",
    },
    {
      field: "module",
      actual: pkg?.module,
      expected: "./lib/index.js",
    },
    {
      field: "types",
      actual: pkg?.types,
      expected: "./lib/index.d.ts",
    },
    {
      field: "files",
      actual: normalizeStringSet(pkg?.files),
      expected: EXPECTED_FILES,
    },
    ...ABSENT_FIELDS.map((field) => ({ field, actual: pkg?.[field], expected: undefined })),
    ...ABSENT_SCRIPTS.map((name) => ({ field: `scripts.${name}`, actual: pkg?.scripts?.[name], expected: undefined })),
  ];

  return checks.filter(({ actual, expected }) => {
    return toComparableString(actual) !== toComparableString(expected);
  });
}

export function runCheck({ log = console.log, error = console.error, exit = process.exit } = {}) {
  const raw = readFileSync(resolve(root, "package.json"), "utf8");
  const pkg = JSON.parse(raw);
  const failures = validatePackageJson(pkg);

  for (const { field, actual, expected } of failures) {
    const actualStr = toComparableString(actual);
    const expectedStr = toComparableString(expected);
    error(`[check-package-scripts] MISMATCH in ${field}`);
    error(`  expected: ${expectedStr}`);
    error(`  actual:   ${actualStr}`);
  }

  if (failures.length > 0) {
    error("\n[check-package-scripts] FAIL — update scripts/check-package-scripts.mjs together with package.json");
    exit(1);
    return;
  }

  log("[check-package-scripts] OK — critical package.json fields match expected values");
  exit(0);
}

const invokedAsScript = typeof process.argv[1] === "string" && resolve(process.argv[1]) === __file;
if (invokedAsScript) {
  runCheck();
}
