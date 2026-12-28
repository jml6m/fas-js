/**
 * The Node version the project is developed, checked and released on is stated once, in .nvmrc.
 * The versions the test suite runs on are the matrix in ci.yml. The workflows install one npm version.
 */
import { assert } from "chai";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOWS = ".github/workflows";
const read = (path) => readFileSync(resolve(ROOT, path), "utf8");

const MATRIX_VERSION = "${{ matrix.node }}";

/** The setup-node steps of a workflow that take their version from neither .nvmrc nor the matrix. */
function stepsWithTheirOwnVersion(text) {
  return text
    .split(/^\s*- /m)
    .filter((step) => step.includes("actions/setup-node@"))
    .filter((step) => {
      const stated = [...step.matchAll(/^\s*(node-version(?:-file)?):[ \t]*(.*?)[ \t]*$/gm)].map((m) => `${m[1]}: ${m[2]}`);
      return stated.length !== 1 || !["node-version-file: .nvmrc", `node-version: ${MATRIX_VERSION}`].includes(stated[0]);
    });
}

const setupStep = (...lines) =>
  ["    steps:", "      - uses: actions/setup-node@abc # v7", "        with:", ...lines.map((l) => `          ${l}`), "      - run: npm ci", ""].join("\n");

describe("the Node version", function () {
  const development = Number(read(".nvmrc"));
  const tested = JSON.parse(/^\s*node: (\[.*\])$/m.exec(read(`${WORKFLOWS}/ci.yml`))[1]);
  const lowestSupported = Number(/^>=(\d+)$/.exec(JSON.parse(read("package.json")).engines.node)[1]);

  for (const file of readdirSync(resolve(ROOT, WORKFLOWS))) {
    it(`${file} states no version of its own`, function () {
      assert.isEmpty(stepsWithTheirOwnVersion(read(`${WORKFLOWS}/${file}`)));
    });
  }

  it(".nvmrc holds a major version inside the supported range", function () {
    assert.isTrue(Number.isInteger(development));
    assert.isAtLeast(development, lowestSupported);
  });

  it("the tests run on the development version and on the lowest supported one", function () {
    assert.includeMembers(tested, [development, lowestSupported]);
  });

  describe("the search for a version of its own", function () {
    it("accepts .nvmrc and the matrix", function () {
      assert.isEmpty(stepsWithTheirOwnVersion(setupStep("node-version-file: .nvmrc", "cache: npm")));
      assert.isEmpty(stepsWithTheirOwnVersion(setupStep(`node-version: ${MATRIX_VERSION}`)));
    });

    it("reports a number, another file, both at once, and no version at all", function () {
      assert.lengthOf(stepsWithTheirOwnVersion(setupStep("node-version: 24")), 1);
      assert.lengthOf(stepsWithTheirOwnVersion(setupStep("node-version-file: package.json")), 1);
      assert.lengthOf(stepsWithTheirOwnVersion(setupStep("node-version-file: .nvmrc", "node-version: 22")), 1);
      assert.lengthOf(stepsWithTheirOwnVersion(setupStep("cache: npm")), 1);
    });
  });
});

const NPM_INSTALL = /npm install -g npm@(\S+)/g;

/** The jobs of a workflow that run `npm ci` before they install the npm version, or without doing so. */
function jobsWithAnotherNpm(text) {
  return text.split(/^(?= {2}[\w-]+:$)/m).filter((job) => /\bnpm ci\b/.test(job.split(NPM_INSTALL)[0]));
}

describe("the npm version", function () {
  const workflows = readdirSync(resolve(ROOT, WORKFLOWS)).map((file) => [file, read(`${WORKFLOWS}/${file}`)]);

  it("is one exact version in every workflow", function () {
    const versions = new Set(workflows.flatMap(([, text]) => [...text.matchAll(NPM_INSTALL)].map((match) => match[1])));
    assert.lengthOf([...versions], 1);
    assert.match([...versions][0], /^\d+\.\d+\.\d+$/);
  });

  for (const [file, text] of workflows) {
    it(`${file} installs it before anything else is installed`, function () {
      assert.isEmpty(jobsWithAnotherNpm(text));
    });
  }

  describe("the search for a job with another npm", function () {
    const job = (name, ...commands) => [`  ${name}:`, "    steps:", ...commands.map((command) => `      - run: ${command}`), ""].join("\n");

    it("accepts a job that installs npm first, and one that installs nothing", function () {
      assert.isEmpty(jobsWithAnotherNpm(job("a", "npm install -g npm@1.2.3", "npm ci") + job("b", "npm view fas-js")));
    });

    it("reports a job that installs npm too late or not at all, whatever the other jobs do", function () {
      const right = job("a", "npm install -g npm@1.2.3", "npm ci");
      assert.lengthOf(jobsWithAnotherNpm(right + job("b", "npm ci")), 1);
      assert.lengthOf(jobsWithAnotherNpm(job("b", "npm ci", "npm install -g npm@1.2.3") + right), 1);
    });
  });
});
