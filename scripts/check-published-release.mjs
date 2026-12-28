/**
 * Release gate: whether a finished release is complete, seen from outside. It only reads GitHub and npm,
 * and names every check that fails. The last job of the Release workflow runs it.
 *
 * It also works by hand for an older release, with RELEASE_TAG, RELEASE_COMMIT, RELEASE_MILESTONE (the
 * number of the milestone) and GITHUB_REPOSITORY set.
 */
import { execFileSync, execSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const NAME = "fas-js";
const WORKFLOW = ".github/workflows/release.yml";
const PROVENANCE = "https://slsa.dev/provenance/v1";

// "Ends in 1", and what it says about "01" and "10"
const RUN = `const fsa = createFSA(["a", "b"], "01", [{ from: "a", to: "a", input: "0" }, { from: "a", to: "b", input: "1" }, { from: "b", to: "a", input: "0" }, { from: "b", to: "b", input: "1" }], "a", "b");
console.log(simulateFSA("01", fsa), simulateFSA("10", fsa));`;
const RIGHT_ANSWER = "true false";
const PROGRAMS = {
  "ES module": ["--input-type=module", `import { createFSA, simulateFSA } from "${NAME}";\n${RUN}`],
  CommonJS: ["--input-type=commonjs", `const { createFSA, simulateFSA } = require("${NAME}");\n${RUN}`],
  bundle: [
    "--input-type=commonjs",
    `const page = { console };\nrequire("node:vm").runInNewContext(require("node:fs").readFileSync("node_modules/${NAME}/lib/bundle.js", "utf8"), page);\nconst { createFSA, simulateFSA } = page.fasJs;\n${RUN}`,
  ],
};

/** What is wrong with the package installed in `folder`, or "" when each format loads and runs an automaton. */
export function installationProblem(folder) {
  for (const [format, [flag, program]] of Object.entries(PROGRAMS)) {
    let answer;
    try {
      const env = { ...process.env, NODE_OPTIONS: "" };
      answer = execFileSync(process.execPath, [flag, "--eval", program], { cwd: folder, env, encoding: "utf8", stdio: "pipe" }).trim();
    } catch (error) {
      return `${format} does not run: ${error.stderr.trim()}`;
    }
    if (answer !== RIGHT_ANSWER) return `${format} gives a wrong answer: ${answer}`;
  }
  return "";
}

/**
 * What is wrong with the provenance of `version`, or "" when npm verified it and it names the workflow and
 * the commit. `report` is what `npm audit signatures --json --include-attestations` prints. Its exit code
 * says nothing: the command also succeeds for a package without provenance.
 */
export function provenanceProblem(report, { version, repository, commit }) {
  const entry = report.verified?.find((candidate) => candidate.name === NAME && candidate.version === version);
  const bundle = entry?.attestationBundles?.find((candidate) => candidate.predicateType === PROVENANCE);
  if (!bundle) return `npm verified no provenance for ${NAME}@${version}`;
  const { predicate } = JSON.parse(Buffer.from(bundle.bundle.dsseEnvelope.payload, "base64").toString("utf8"));
  const { externalParameters, resolvedDependencies } = predicate.buildDefinition;
  const found = [externalParameters.workflow.repository, externalParameters.workflow.path, resolvedDependencies[0].digest.gitCommit].join(" ");
  const expected = [`https://github.com/${repository}`, WORKFLOW, commit].join(" ");
  return found === expected ? "" : `built from ${found}, not from ${expected}`;
}

/** The checks of the release `tag`, each with a function that returns what is wrong, or "". */
function releaseChecks({ tag, commit, milestone, repository, folder }) {
  const version = tag.slice(1);
  const github = (path) => JSON.parse(execFileSync("gh", ["api", `repos/${repository}/${path}`], { encoding: "utf8", stdio: "pipe" }));
  const differs = (found, expected) => (found === expected ? "" : `expected ${expected}, found ${found}`);
  return [
    // With `refs/`: GitHub doesn't find an annotated tag as `commits/tags/<tag>`
    { name: `${tag} is on the released commit`, attempts: 7, problem: () => differs(github(`commits/refs/tags/${tag}`).sha, commit) },
    // Never a draft or a prerelease
    { name: "The GitHub release is published and marked latest", attempts: 7, problem: () => differs(github("releases/latest").tag_name, tag) },
    {
      name: "The milestone is closed, with nothing open",
      attempts: 7,
      problem: () => {
        const { state, open_issues: open } = github(`milestones/${milestone}`);
        return differs(`${state}, ${open} open`, "closed, 0 open");
      },
    },
    {
      name: "The GitHub release is immutable, and its attestation is valid",
      attempts: 7,
      problem: () => {
        execFileSync("gh", ["release", "verify", tag, "--repo", repository], { stdio: "pipe" });
        return "";
      },
    },
    {
      name: `npm's latest is ${version}`,
      attempts: 60,
      problem: () => differs(execSync(`npm view ${NAME} dist-tags.latest --prefer-online`, { cwd: folder, encoding: "utf8", stdio: "pipe" }).trim(), version),
    },
    {
      name: "A new installation works as ES module, CommonJS and bundle",
      attempts: 7,
      problem: () => {
        execSync(`npm install ${NAME}@${version} --prefer-online --no-audit --no-fund`, { cwd: folder, stdio: "pipe" });
        return installationProblem(folder);
      },
    },
    {
      name: "The provenance names this repository, the Release workflow and the released commit",
      attempts: 7,
      problem: () => {
        const report = execSync("npm audit signatures --json --include-attestations", { cwd: folder, encoding: "utf8", stdio: "pipe", maxBuffer: 2 ** 28 });
        return provenanceProblem(JSON.parse(report), { version, repository, commit });
      },
    },
  ];
}

/**
 * Runs each check until it passes or its attempts are used up, because GitHub and npm can answer with the
 * state from a moment ago. Returns the failed ones as `name: problem`.
 */
export async function confirm(checks, pause) {
  const failed = [];
  for (const { name, attempts, problem } of checks) {
    let found = "";
    for (let attempt = 1; attempt <= attempts; attempt++) {
      if (attempt > 1) await pause();
      try {
        found = problem();
      } catch (error) {
        found = String(error.stderr || error.message).trim();
      }
      if (!found) break;
    }
    if (found) failed.push(`${name}: ${found}`);
    else console.log(`OK: ${name}`);
  }
  return failed;
}

async function main() {
  const { RELEASE_TAG: tag, RELEASE_COMMIT: commit, RELEASE_MILESTONE: milestone, GITHUB_REPOSITORY: repository } = process.env;
  if (!/^v\d+\.\d+\.\d+$/.test(tag)) throw new Error(`RELEASE_TAG must be vX.Y.Z, found ${tag}`);
  const folder = mkdtempSync(join(tmpdir(), "fas-js-release-"));
  try {
    writeFileSync(join(folder, "package.json"), '{ "private": true }');
    const failed = await confirm(releaseChecks({ tag, commit, milestone, repository, folder }), () => sleep(10_000));
    for (const problem of failed) console.error(`::error::${problem}`);
    process.exitCode = failed.length ? 1 : 0;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
