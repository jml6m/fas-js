/**
 * Unit tests for scripts/check-published-release.mjs. Nothing here asks GitHub or npm.
 */
import { assert } from "chai";
import { execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { parseTarballNameFromPackOutput } from "../scripts/check-npm-pack.mjs";
import { confirm, installationProblem, provenanceProblem } from "../scripts/check-published-release.mjs";

const root = resolve(import.meta.dirname, "..");
const RELEASE = { version: "1.12.0", repository: "jml6m/fas-js", commit: "abc123" };

/** What npm reports for a package that a workflow built */
function report({ version = "1.12.0", repository = "https://github.com/jml6m/fas-js", path = ".github/workflows/release.yml", gitCommit = "abc123" } = {}) {
  const statement = {
    predicate: { buildDefinition: { externalParameters: { workflow: { repository, path } }, resolvedDependencies: [{ digest: { gitCommit } }] } },
  };
  const payload = Buffer.from(JSON.stringify(statement)).toString("base64");
  return {
    invalid: [],
    missing: [],
    verified: [
      {
        name: "fas-js",
        version,
        attestationBundles: [
          { predicateType: "https://github.com/npm/attestation/tree/main/specs/publish/v0.1", bundle: {} },
          { predicateType: "https://slsa.dev/provenance/v1", bundle: { dsseEnvelope: { payload } } },
        ],
      },
    ],
  };
}

describe("check-published-release", function () {
  describe("provenanceProblem", function () {
    it("passes when npm verified it for this version, workflow and commit", function () {
      assert.equal(provenanceProblem(report(), RELEASE), "");
    });

    for (const [name, found] of [
      ["there is none", { invalid: [], missing: [], verified: [] }],
      ["the report has no list of verified packages", { invalid: [], missing: [] }],
      ["it is for another version", report({ version: "1.11.0" })],
    ]) {
      it(`fails when ${name}`, function () {
        assert.equal(provenanceProblem(found, RELEASE), "npm verified no provenance for fas-js@1.12.0");
      });
    }

    for (const [name, origin] of [
      ["repository", { repository: "https://github.com/someone/fas-js" }],
      ["workflow", { path: ".github/workflows/other.yml" }],
      ["commit", { gitCommit: "def456" }],
    ]) {
      it(`fails when it names another ${name}`, function () {
        assert.match(
          provenanceProblem(report(origin), RELEASE),
          /^built from .*, not from https:\/\/github\.com\/jml6m\/fas-js \.github\/workflows\/release\.yml abc123$/
        );
      });
    }
  });

  describe("installationProblem", function () {
    this.timeout(60_000);
    let folder;

    beforeEach(function () {
      folder = mkdtempSync(join(tmpdir(), "fas-js-installed-"));
      mkdirSync(join(folder, "node_modules"));
    });

    afterEach(function () {
      rmSync(folder, { recursive: true, force: true });
    });

    /** Puts a package in place of fas-js that has these files */
    function install(files) {
      const target = join(folder, "node_modules", "fas-js");
      mkdirSync(join(target, "lib"), { recursive: true });
      const exported = { ".": { import: "./index.mjs", require: "./index.cjs" } };
      writeFileSync(join(target, "package.json"), JSON.stringify({ name: "fas-js", exports: exported }));
      for (const [name, code] of Object.entries(files)) writeFileSync(join(target, name), code);
    }

    const ESM = "export const createFSA = () => 0;\nexport const simulateFSA = (word) => word.endsWith('1');\n";
    const CJS = "exports.createFSA = () => 0;\nexports.simulateFSA = (word) => word.endsWith('1');\n";
    const BUNDLE = "var fasJs = { createFSA: () => 0, simulateFSA: (word) => word.endsWith('1') };\n";

    it("passes for the package as it is packed now", function () {
      const packed = execSync(`npm pack --pack-destination "${folder}"`, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
      execSync(`tar -xzf "${parseTarballNameFromPackOutput(packed)}"`, { cwd: folder });
      renameSync(join(folder, "package"), join(folder, "node_modules", "fas-js"));
      assert.equal(installationProblem(folder), "");
    });

    it("passes for a package where each format works", function () {
      install({ "index.mjs": ESM, "index.cjs": CJS, "lib/bundle.js": BUNDLE });
      assert.equal(installationProblem(folder), "");
    });

    for (const [format, files] of [
      ["ES module", { "index.cjs": CJS, "lib/bundle.js": BUNDLE }],
      ["CommonJS", { "index.mjs": ESM, "lib/bundle.js": BUNDLE }],
      ["bundle", { "index.mjs": ESM, "index.cjs": CJS }],
    ]) {
      it(`names the ${format} when it does not load`, function () {
        install(files);
        assert.match(installationProblem(folder), new RegExp(`^${format} does not run: `));
      });
    }

    it("fails when a format loads and answers wrong", function () {
      install({ "index.mjs": ESM, "index.cjs": CJS.replace("endsWith('1')", "endsWith('0')"), "lib/bundle.js": BUNDLE });
      assert.equal(installationProblem(folder), "CommonJS gives a wrong answer: false true");
    });
  });

  describe("confirm", function () {
    let pauses;
    const pause = () => {
      pauses += 1;
    };

    beforeEach(function () {
      pauses = 0;
    });

    it("asks again until the answer is right", async function () {
      const answers = ["old state", "old state", ""];
      assert.deepEqual(await confirm([{ name: "Tag", attempts: 5, problem: () => answers.shift() }], pause), []);
      assert.equal(pauses, 2);
    });

    it("names every check that stays wrong, with its last answer", async function () {
      const fail = () => {
        throw Object.assign(new Error("Command failed"), { stderr: "404 Not Found\n" });
      };
      const failed = await confirm(
        [
          { name: "Tag", attempts: 2, problem: fail },
          { name: "npm", attempts: 1, problem: () => "" },
          { name: "Milestone", attempts: 1, problem: () => "found open" },
        ],
        pause
      );
      assert.deepEqual(failed, ["Tag: 404 Not Found", "Milestone: found open"]);
      assert.equal(pauses, 1);
    });
  });
});
