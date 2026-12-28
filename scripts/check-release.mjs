/**
 * Release gate: what has to be true before a version goes out. The Release workflow runs it first, in a
 * dry run too, and writes nothing unless it passes. Every problem is reported, not only the first one.
 *
 * It reads GitHub through the `gh` command. Titles and descriptions from there are only ever data.
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __file = fileURLToPath(import.meta.url);
const root = resolve(dirname(__file), "..");

const NOTES_START = "<!-- release-notes:start -->";
const NOTES_END = "<!-- release-notes:end -->";
const RESUME = 'To continue a release that stopped halfway, open that run and choose "Re-run failed jobs".';

/** The highest vX.Y.Z among `tags`, as numbers, or undefined when there is none. */
function lastRelease(tags) {
  return tags
    .map((tag) => /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag))
    .filter(Boolean)
    .map((match) => match.slice(1).map(Number))
    .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
    .at(-1);
}

/**
 * What is wrong with releasing `version`, or "" when nothing is. `tags` are the tags of the repository,
 * `published` the versions on npm.
 */
export function versionProblem(version, tags, published) {
  if (tags.includes(`v${version}`)) return `v${version} is already tagged. ${RESUME}`;
  if (published.includes(version)) return `${version} is already on npm. ${RESUME}`;
  const last = lastRelease(tags);
  if (!last) return "There is no release tag to compare with. The checkout needs every tag.";
  const [major, minor] = last;
  const allowed = [`${major}.${minor + 1}.0`, `${major + 1}.0.0`];
  if (allowed.includes(version)) return "";
  return `After v${last.join(".")} comes ${allowed.join(" or ")}. package.json says ${version}.`;
}

/** The text between the two marker lines of a pull request description, or "" when it has no markers. */
export function releaseNotes(description) {
  const lines = description.split(/\r?\n/).map((line) => line.trimEnd());
  const markers = lines.filter((line) => line === NOTES_START || line === NOTES_END);
  if (markers.length === 0) return "";
  if (markers.join() !== [NOTES_START, NOTES_END].join()) {
    throw new Error(`The release notes need one line ${NOTES_START} and after it one line ${NOTES_END}.`);
  }
  return lines
    .slice(lines.indexOf(NOTES_START) + 1, lines.indexOf(NOTES_END))
    .join("\n")
    .trim();
}

/** What still keeps the milestone from being done. Only the issue that tracks the release may be open, never a pull request. */
function openItems(milestone, github) {
  return github(`issues?milestone=${milestone}&state=open`)
    .filter((item) => item.pull_request || !item.labels.some((label) => label.name === "release"))
    .map((item) => `#${item.number} ${item.title}`);
}

/**
 * The pull requests that `commits` of the default branch came from, and whatever is not in the milestone
 * `line`. A release branch arrives as one commit, so the pull requests merged into it are looked at too.
 */
function releasedPullRequests({ commits, line, defaultBranch, repository, github }) {
  const merged = new Map();
  const strays = [];
  const note = (pull, where = "") => {
    if (pull.milestone?.title !== line) strays.push(`#${pull.number} ${pull.title}: ${pull.milestone?.title ?? "no milestone"}${where}`);
  };
  for (const commit of commits) {
    const pull = github(`commits/${commit.sha}/pulls`).find((candidate) => candidate.merged_at && candidate.base.ref === defaultBranch);
    if (!pull) strays.push(`${commit.sha.slice(0, 7)} ${commit.subject}: no merged pull request`);
    else merged.set(pull.number, pull);
  }
  for (const pull of merged.values()) {
    note(pull);
    // The branch of a fork can have the same name as one here
    if (pull.head.repo?.full_name !== repository) continue;
    const branch = pull.head.ref;
    for (const inner of github(`pulls?state=closed&base=${encodeURIComponent(branch)}`)) {
      if (inner.merged_at) note(inner, `, merged into ${branch}`);
    }
  }
  return { pulls: [...merged.values()], strays };
}

/**
 * Checks a release. `github(path)` returns the list GitHub has under that path of the repository, and
 * `commits` are the ones of the default branch since the last release.
 */
export function checkRelease({ version, tags, published, commits, defaultBranch, repository, github }) {
  const parts = /^(\d+)\.(\d+)\.0$/.exec(version);
  if (!parts) return { problems: [`Releases are major.minor: package.json must be X.Y.0, found ${version}.`] };

  const line = `v${parts[1]}.${parts[2]}`;
  const problems = [versionProblem(version, tags, published)].filter(Boolean);

  const milestone = github("milestones?state=all").find((candidate) => candidate.title === line)?.number;
  if (!milestone) {
    problems.push(`There is no ${line} milestone. Create it and put the pull requests of this release in it.`);
  } else {
    const open = openItems(milestone, github);
    if (open.length) problems.push(`${line} still has open issues or pull requests:\n${open.join("\n")}`);
  }

  const { pulls, strays } = releasedPullRequests({ commits, line, defaultBranch, repository, github });
  if (strays.length) {
    problems.push(`Not everything since the last release is in the ${line} milestone. Put each of these in it, or revert it:\n${strays.join("\n")}`);
  }

  const notes = [];
  for (const pull of pulls) {
    try {
      notes.push(releaseNotes(pull.body ?? ""));
    } catch (error) {
      problems.push(`#${pull.number}: ${error.message} Correct the description, then start a new run.`);
    }
  }
  const text = notes.filter(Boolean).join("\n\n");
  if (!text) {
    problems.push(
      `No release notes. Put them between a line ${NOTES_START} and a line ${NOTES_END} in the description of the release pull request. That works after the merge too. Then start a new run.`
    );
  }
  return { problems, milestone, notes: text };
}

function git(...args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);
}

async function publishedVersions(name) {
  const response = await fetch(`https://registry.npmjs.org/${name}`, { headers: { "cache-control": "no-cache" } });
  if (!response.ok) throw new Error(`npm answered ${response.status} for ${name}`);
  return Object.keys((await response.json()).versions);
}

async function main() {
  const { GITHUB_REPOSITORY, GITHUB_SERVER_URL, GITHUB_SHA, DEFAULT_BRANCH, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
  const { name, version } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  const tag = `v${version}`;
  const tags = git("tag");
  const previous = lastRelease(tags.filter((candidate) => candidate !== tag));
  const range = previous ? `v${previous.join(".")}..${GITHUB_SHA}` : GITHUB_SHA;
  const commits = git("log", "--first-parent", "--reverse", "--format=%H %s", range).map((entry) => ({
    sha: entry.slice(0, entry.indexOf(" ")),
    subject: entry.slice(entry.indexOf(" ") + 1),
  }));

  const { problems, milestone, notes } = checkRelease({
    version,
    tags,
    published: await publishedVersions(name),
    commits,
    defaultBranch: DEFAULT_BRANCH,
    repository: GITHUB_REPOSITORY,
    github: (path) =>
      JSON.parse(
        execFileSync("gh", ["api", "--paginate", "--slurp", `repos/${GITHUB_REPOSITORY}/${path}${path.includes("?") ? "&" : "?"}per_page=100`], {
          encoding: "utf8",
          maxBuffer: 2 ** 28,
        })
      ).flat(),
  });
  if (problems.length) {
    for (const problem of problems) console.error(`::error::${problem}`);
    process.exit(1);
  }

  const text = `${notes}\n\n**All changes:** ${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/compare/v${previous.join(".")}...${tag}`;
  const end = `end-${randomUUID()}`;
  appendFileSync(GITHUB_OUTPUT, `name=${name}\nversion=${version}\ntag=${tag}\nmilestone=${milestone}\nnotes<<${end}\n${text}\n${end}\n`);
  appendFileSync(GITHUB_STEP_SUMMARY, `# ${tag}\n\n${text}\n`);
  console.log(`[check-release] OK — ${tag}, ${commits.length} commits since v${previous.join(".")}`);
}

if (process.argv[1] && resolve(process.argv[1]) === __file) {
  await main();
}
