/**
 * Unit tests for scripts/check-package-scripts.mjs.
 * Exercises package.json critical-field validation via mocked package.json content.
 */
import { assert } from "chai";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validatePackageJson } from "../scripts/check-package-scripts.mjs";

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
    tampered.devDependencies.mocha = "^99.0.0";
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
    tampered.exports["."].import = "./lib/evil.js";
    assert.isFalse(isPackageJsonValid(tampered));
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

  for (const field of ["dependencies", "peerDependencies", "optionalDependencies"]) {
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
});
