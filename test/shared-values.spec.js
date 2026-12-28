/**
 * The values that several files share: AGENTS.md lists where each one is written. A copy that a tool can't
 * do without is compared here with the original.
 */
import { assert } from "chai";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOWS = ".github/workflows";
const read = (path) => readFileSync(resolve(ROOT, path), "utf8");
const packageJson = JSON.parse(read("package.json"));

describe("the coverage floor", function () {
  it("is the target in codecov.yml, which can't read .c8rc.json", function () {
    const target = Number(/^ *target: (\d+)%$/m.exec(read("codecov.yml"))[1]);
    const { lines, statements, functions, branches } = JSON.parse(read(".c8rc.json"));
    assert.deepEqual([lines, statements, functions, branches], [target, target, target, target]);
  });
});

describe("the Node versions", function () {
  it("are the same in engines, for users, and in devEngines, for work on fas-js", function () {
    // npm ignores engines for the project itself once there is a devEngines
    assert.deepEqual(packageJson.devEngines.runtime, { name: "node", version: packageJson.engines.node });
  });

  it("are major versions, and development is not on an unsupported one", function () {
    // ci.yml takes the lowest supported version from this form
    const lowest = /^>=(\d+)$/.exec(packageJson.engines.node);
    assert.isNotNull(lowest, packageJson.engines.node);
    assert.match(read(".nvmrc"), /^\d+\n$/);
    assert.isAtLeast(Number(read(".nvmrc")), Number(lowest[1]));
  });
});

const NPM_INSTALL = 'npm install -g "$NPM"';

/** The jobs of a workflow that run `npm ci` before they install the npm version, or without doing so. */
function jobsWithAnotherNpm(text) {
  return text.split(/^(?= {2}[\w-]+:$)/m).filter((job) => /\bnpm ci\b/.test(job.split(NPM_INSTALL)[0]));
}

describe("the npm version", function () {
  const workflows = readdirSync(resolve(ROOT, WORKFLOWS)).map((file) => [file, read(`${WORKFLOWS}/${file}`)]);

  it("is one exact version", function () {
    assert.match(packageJson.packageManager, /^npm@\d+\.\d+\.\d+$/);
  });

  for (const [file, text] of workflows) {
    it(`${file} installs it before anything else is installed`, function () {
      assert.isEmpty(jobsWithAnotherNpm(text));
    });
  }

  describe("the search for a job with another npm", function () {
    const job = (name, ...commands) => [`  ${name}:`, "    steps:", ...commands.map((command) => `      - run: ${command}`), ""].join("\n");

    it("accepts a job that installs npm first, and one that installs nothing", function () {
      assert.isEmpty(jobsWithAnotherNpm(job("a", NPM_INSTALL, "npm ci") + job("b", "npm view fas-js")));
    });

    it("reports a job that installs npm too late or not at all, whatever the other jobs do", function () {
      const right = job("a", NPM_INSTALL, "npm ci");
      assert.lengthOf(jobsWithAnotherNpm(right + job("b", "npm ci")), 1);
      assert.lengthOf(jobsWithAnotherNpm(job("b", "npm ci", NPM_INSTALL) + right), 1);
    });
  });
});
