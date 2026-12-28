/**
 * Unit tests for scripts/check-release.mjs. GitHub is a table of answers, written out in each test.
 */
import { assert } from "chai";
import { checkRelease, releaseNotes, versionProblem } from "../scripts/check-release.mjs";

const TAGS = ["v1.9.0", "v1.10.0", "v1.11.0", "v1.3.2", "nightly"];
const START = "<!-- release-notes:start -->";
const END = "<!-- release-notes:end -->";
const NOTES = `## Release notes\n\n${START}\n- Faster.\n${END}\n\n## Verification\n`;

function pull(number, { title = "Change", milestone = "v1.12", base = "master", branch = `topic/${number}`, body = "", merged = true, repository = "o/r" } = {}) {
  return {
    number,
    title,
    body,
    milestone: milestone && { title: milestone },
    merged_at: merged ? "2026-12-28T00:00:00Z" : null,
    base: { ref: base },
    head: { ref: branch, repo: repository && { full_name: repository } },
  };
}

/** Checks 1.12.0 against a repository where the release pull request #90 is the only commit since v1.11.0. `answers` replaces what GitHub says. */
function check(answers = {}, input = {}) {
  const github = {
    "milestones?state=all": [
      { title: "v1.11", number: 5 },
      { title: "v1.12", number: 6 },
    ],
    "issues?milestone=6&state=open": [{ number: 80, title: "Release v1.12.0", labels: [{ name: "release" }] }],
    "commits/aaaaaaaaaa/pulls": [pull(90, { title: "Release", branch: "chore/v1.12-prep", body: NOTES })],
    "pulls?state=closed&base=chore%2Fv1.12-prep": [pull(70), pull(71, { milestone: "v1.11", merged: false })],
    ...answers,
  };
  return checkRelease({
    version: "1.12.0",
    tags: TAGS,
    published: ["1.10.0", "1.11.0"],
    commits: [{ sha: "aaaaaaaaaa", subject: "Release v1.12.0" }],
    defaultBranch: "master",
    repository: "o/r",
    github: (path) => {
      assert.property(github, path);
      return github[path];
    },
    ...input,
  });
}

describe("check-release", function () {
  describe("versionProblem", function () {
    for (const version of ["1.12.0", "2.0.0"]) {
      it(`takes ${version} after v1.11.0`, function () {
        assert.equal(versionProblem(version, TAGS, ["1.11.0"]), "");
      });
    }

    for (const version of ["1.13.0", "3.0.0", "2.1.0", "1.8.0"]) {
      it(`refuses ${version} after v1.11.0`, function () {
        assert.equal(versionProblem(version, TAGS, ["1.11.0"]), `After v1.11.0 comes 1.12.0 or 2.0.0. package.json says ${version}.`);
      });
    }

    it("refuses a tagged version, and says how to continue", function () {
      assert.match(versionProblem("1.11.0", TAGS, []), /^v1\.11\.0 is already tagged\. .*"Re-run failed jobs"\.$/);
    });

    it("refuses a version that is on npm without a tag", function () {
      assert.match(versionProblem("1.12.0", TAGS, ["1.12.0"]), /^1\.12\.0 is already on npm\. .*"Re-run failed jobs"\.$/);
    });

    it("refuses to guess when the tags are missing", function () {
      assert.match(versionProblem("1.12.0", ["nightly"], []), /needs every tag/);
    });
  });

  describe("releaseNotes", function () {
    it("keeps everything between the markers, also a # line in a code block", function () {
      const text = "Install:\n\n```bash\n# first\nnpm install fas-js\n```\n\n## Breaking\n\nA <!-- comment --> stays.";
      assert.equal(releaseNotes(`Intro\n\n${START}\n\n${text}\n\n${END}\n\n## Verification\n`), text);
    });

    it("reads Windows line ends and spaces after a marker", function () {
      assert.equal(releaseNotes(`${START}  \r\nOne\r\nTwo\r\n${END}\r\n`), "One\nTwo");
    });

    it("finds nothing without markers, or with nothing between them", function () {
      assert.equal(releaseNotes("## Release notes\n\nText\n"), "");
      assert.equal(releaseNotes(`Put it between \`${START}\` and \`${END}\`.`), "");
      assert.equal(releaseNotes(`${START}\n\n${END}`), "");
    });

    for (const [name, description] of [
      ["the end is missing", `${START}\nText\n`],
      ["the start is missing", `Text\n${END}\n`],
      ["they are swapped", `${END}\nText\n${START}\n`],
      ["they are there twice", `${START}\nA\n${END}\n${START}\nB\n${END}\n`],
    ]) {
      it(`throws when ${name}`, function () {
        assert.throws(() => releaseNotes(description), /need one line .*start.* and after it one line .*end/);
      });
    }
  });

  describe("checkRelease", function () {
    it("passes when the milestone is done, everything is in it, and there are notes", function () {
      assert.deepEqual(check(), { problems: [], milestone: 6, notes: "- Faster." });
    });

    it("refuses a patch version", function () {
      assert.deepEqual(check({}, { version: "1.11.1" }).problems, ["Releases are major.minor: package.json must be X.Y.0, found 1.11.1."]);
    });

    it("reports the problem with the version", function () {
      assert.match(check({}, { published: ["1.12.0"] }).problems.join(), /already on npm/);
    });

    it("fails without the milestone", function () {
      const { problems } = check({ "milestones?state=all": [{ title: "v1.11", number: 5 }] });
      assert.deepEqual(problems, ["There is no v1.12 milestone. Create it and put the pull requests of this release in it."]);
    });

    it("lists what is open in the milestone, also a pull request with the release label", function () {
      const labels = [{ name: "release" }];
      const { problems } = check({
        "issues?milestone=6&state=open": [
          { number: 80, title: "Release v1.12.0", labels },
          { number: 81, title: "A bug", labels: [] },
          { number: 82, title: "A pull request", labels, pull_request: {} },
        ],
      });
      assert.deepEqual(problems, ["v1.12 still has open issues or pull requests:\n#81 A bug\n#82 A pull request"]);
    });

    it("names a commit without a merged pull request into the default branch", function () {
      const { problems } = check({ "commits/aaaaaaaaaa/pulls": [pull(90, { merged: false }), pull(91, { base: "chore/v1.12-prep" })] });
      assert.include(problems[0], "\naaaaaaa Release v1.12.0: no merged pull request");
    });

    it("names what is not in the milestone, on the default branch and inside the release branch", function () {
      const { problems } = check({
        "commits/aaaaaaaaaa/pulls": [pull(90, { milestone: null, branch: "chore/v1.12-prep", body: NOTES })],
        "pulls?state=closed&base=chore%2Fv1.12-prep": [pull(70), pull(71, { milestone: "v1.13" }), pull(72, { milestone: null })],
      });
      assert.deepEqual(problems, [
        "Not everything since the last release is in the v1.12 milestone. Put each of these in it, or revert it:\n" +
          "#90 Change: no milestone\n#71 Change: v1.13, merged into chore/v1.12-prep\n#72 Change: no milestone, merged into chore/v1.12-prep",
      ]);
    });

    for (const repository of ["someone/r", null]) {
      it(`does not look inside the branch of ${repository ? "a fork" : "a deleted fork"}`, function () {
        const { problems } = check({ "commits/aaaaaaaaaa/pulls": [pull(90, { branch: "chore/v1.11-prep", body: NOTES, repository })] });
        assert.deepEqual(problems, []);
      });
    }

    it("joins the notes of several pull requests, and reads one with two commits once", function () {
      const { problems, notes } = check(
        {
          "commits/bbbbbbbbbb/pulls": [pull(90, { branch: "chore/v1.12-prep", body: NOTES })],
          "commits/cccccccccc/pulls": [pull(92, { body: `${START}\n- Smaller.\n${END}` })],
          "pulls?state=closed&base=topic%2F92": [],
        },
        { commits: ["aaaaaaaaaa", "bbbbbbbbbb", "cccccccccc"].map((sha) => ({ sha, subject: "" })) }
      );
      assert.deepEqual(problems, []);
      assert.equal(notes, "- Faster.\n\n- Smaller.");
    });

    it("fails without notes, and with a broken marker", function () {
      const release = (body) => check({ "commits/aaaaaaaaaa/pulls": [pull(90, { branch: "chore/v1.12-prep", body })] }).problems;
      assert.match(release(null)[0], /^No release notes\. Put them between/);
      assert.match(release(`${START}\nText`)[0], /^#90: The release notes need one line/);
    });

    it("reports every problem at once", function () {
      const { problems } = check({ "milestones?state=all": [], "commits/aaaaaaaaaa/pulls": [] }, { version: "1.14.0" });
      assert.lengthOf(problems, 4);
    });
  });
});
