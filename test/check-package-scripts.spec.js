/**
 * Unit tests for scripts/check-package-scripts.mjs.
 * Exercises package.json critical-field validation via mocked package.json content.
 */
import { assert } from "chai";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inexactVersions, runCheck, validatePackageJson } from "../scripts/check-package-scripts.mjs";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, "..");

// Read the actual package.json for use in tests
const REAL_PKG = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const isPackageJsonValid = (pkg) => validatePackageJson(pkg).length === 0;

describe("check-package-scripts", function () {
  it("passes with the real package.json", function () {
    assert.isTrue(isPackageJsonValid(REAL_PKG));
  });

  it("allows version changes", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.version = "1.7.1";
    assert.isTrue(isPackageJsonValid(tampered));
  });

  it("allows devDependencies changes", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.devDependencies.mocha = "99.0.0";
    assert.isTrue(isPackageJsonValid(tampered));
  });

  it("detects a tampered scripts.test", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.scripts.test = "mocha test/**/*.spec.js";
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("detects a tampered lint script", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.scripts.lint = "eslint src";
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("detects a tampered lint:encoding script", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.scripts["lint:encoding"] = "echo ok";
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("detects a tampered check:published-imports script", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.scripts["check:published-imports"] = "echo ok";
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("detects a tampered health:circular script", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.scripts["health:circular"] = "echo ok";
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("detects a tampered check:security script", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.scripts["check:security"] = "echo ok";
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("detects a tampered check:package-scripts script", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.scripts["check:package-scripts"] = "echo ok";
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("detects a tampered check:guard-tests script", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.scripts["check:guard-tests"] = "echo ok";
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("detects a tampered prepublishOnly script", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.scripts.prepublishOnly = "npm run build";
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("detects a tampered exports map", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.exports["."].import.default = "./lib/evil.js";
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("detects a side effect that is no longer declared", function () {
    assert.deepEqual(
      validatePackageJson({ ...REAL_PKG, sideEffects: false }).map((failure) => failure.field),
      ["sideEffects"]
    );
  });

  it("detects a tampered files list", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    tampered.files = ["lib", "src"];
    assert.isFalse(isPackageJsonValid(tampered));
  });

  it("allows a reordered files list", function () {
    const reordered = JSON.parse(JSON.stringify(REAL_PKG));
    reordered.files = [...reordered.files].reverse();
    assert.isTrue(isPackageJsonValid(reordered));
  });

  it("detects removal of scripts.build", function () {
    const tampered = JSON.parse(JSON.stringify(REAL_PKG));
    delete tampered.scripts.build;
    assert.isFalse(isPackageJsonValid(tampered));
  });

  for (const [change, exports] of [
    ["a second entry point", { ...REAL_PKG.exports, "./internal": "./lib/bundle.js" }],
    ["one types file for both formats", { ...REAL_PKG.exports, ".": { types: "./lib/index.d.ts", import: "./lib/index.js", require: "./lib/index.cjs" } }],
    ["a missing module-sync condition", { ".": { import: REAL_PKG.exports["."].import, require: REAL_PKG.exports["."].require } }],
    ["a condition added to the main entry point", { ...REAL_PKG.exports, ".": { browser: "./lib/bundle.js", ...REAL_PKG.exports["."] } }],
  ]) {
    it(`detects ${change} in exports`, function () {
      assert.deepEqual(
        validatePackageJson({ ...REAL_PKG, exports }).map((failure) => failure.field),
        ["exports"]
      );
    });
  }

  for (const name of ["typecheck", "health:dead", "health:dead:strict", "format:check", "audit:ci", "docs:lint", "docs:agent-length", "prebuild", "postbuild"]) {
    it(`detects "|| true" in ${name}, which could then not fail`, function () {
      const scripts = { ...REAL_PKG.scripts, [name]: `${REAL_PKG.scripts[name]} || true` };
      assert.deepEqual(
        validatePackageJson({ ...REAL_PKG, scripts }).map((failure) => failure.field),
        [`scripts.${name}`]
      );
    });
  }

  it("detects a folder of commands in directories", function () {
    const directories = { ...REAL_PKG.directories, bin: "lib" };
    assert.deepEqual(
      validatePackageJson({ ...REAL_PKG, directories }).map((failure) => failure.field),
      ["directories"]
    );
  });

  for (const field of ["dependencies", "peerDependencies", "optionalDependencies", "bundleDependencies", "bin", "aFieldNobodyListed"]) {
    it(`detects ${field}`, function () {
      const tampered = { ...REAL_PKG, [field]: { chai: "^4.5.0" } };
      assert.deepEqual(
        validatePackageJson(tampered).map((failure) => failure.field),
        [field]
      );
    });
  }

  for (const script of ["preinstall", "install", "postinstall"]) {
    it(`detects a script that runs on install: ${script}`, function () {
      const tampered = { ...REAL_PKG, scripts: { ...REAL_PKG.scripts, [script]: "node setup.js" } };
      assert.deepEqual(
        validatePackageJson(tampered).map((failure) => failure.field),
        [`scripts.${script}`]
      );
    });
  }

  it("check-package-scripts.mjs itself exits 0 against the real package.json", async function () {
    const { execFileSync } = await import("node:child_process");
    assert.doesNotThrow(() =>
      execFileSync("node", ["scripts/check-package-scripts.mjs"], {
        cwd: root,
        stdio: "pipe",
        encoding: "utf8",
      })
    );
  });

  describe("exact versions", function () {
    it("accepts the real package.json", function () {
      assert.deepEqual(inexactVersions(REAL_PKG), []);
    });

    it("accepts any exact version of any package, and needs neither field", function () {
      assert.deepEqual(inexactVersions({ devDependencies: { a: "0.0.1", "@b/c": "10.20.30" }, overrides: { d: "99.0.0" } }), []);
      assert.deepEqual(inexactVersions({}), []);
    });

    const INEXACT = [
      ["a caret range", "^1.2.3"],
      ["a tilde range", "~1.2.3"],
      ["a comparison", ">=1.2.3"],
      ["an equals sign", "=1.2.3"],
      ["a leading v", "v1.2.3"],
      ["two versions", "1.2.3 || 2.0.0"],
      ["a span", "1.2.3 - 2.0.0"],
      ["an x", "1.2.x"],
      ["a part left out", "1.2"],
      ["a star", "*"],
      ["nothing", ""],
      ["a tag", "latest"],
      ["a prerelease", "1.2.3-beta.1"],
      ["build data", "1.2.3+1"],
      ["a leading zero in the first number", "01.2.3"],
      ["a leading zero in the second number", "1.02.3"],
      ["a leading zero in the third number", "1.2.03"],
      ["a space", "1.2.3 "],
      ["a line break", "1.2.3\n"],
      ["another package", "npm:other@1.2.3"],
      ["a repository", "github:someone/other"],
      ["a folder", "file:../other"],
      ["a reference to another entry", "$other"],
      ["an override inside one package", { other: "1.2.3" }],
      ["a list", ["1.2.3"]],
    ];
    for (const [what, version] of INEXACT) {
      for (const field of ["devDependencies", "overrides"]) {
        it(`reports ${what} in ${field}`, function () {
          assert.deepEqual(inexactVersions({ [field]: { exact: "1.2.3", tool: version } }), [{ field: `${field}.tool`, version }]);
        });
      }
    }

    function run(pkg) {
      const result = { errors: [], exits: [] };
      runCheck({ pkg, log: () => {}, error: (line) => result.errors.push(line), exit: (code) => result.exits.push(code) });
      return result;
    }

    it("fails the script, and says to change package.json and not the script", function () {
      const { errors, exits } = run({ ...REAL_PKG, devDependencies: { ...REAL_PKG.devDependencies, tool: "^1.2.3" } });
      assert.deepEqual(exits, [1]);
      assert.deepEqual(errors, ["[check-package-scripts] devDependencies.tool is ^1.2.3. Write one exact version, like 1.2.3, in package.json."]);
    });

    it("lets the script pass when every version is exact", function () {
      assert.deepEqual(run(REAL_PKG), { errors: [], exits: [0] });
    });

    it("reports a package in both fields when only one of them is exact", function () {
      assert.deepEqual(inexactVersions({ devDependencies: { tool: "^1.2.3" }, overrides: { tool: "1.2.3" } }), [
        { field: "devDependencies.tool", version: "^1.2.3" },
      ]);
    });
  });
});
