/**
 * Runs the script inside .github/workflows/close-linked-issues.yml, read from the file itself,
 * against a stand-in for GitHub. The expected issues are written out in each test.
 */
import { assert } from "chai";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(resolve(ROOT, path), "utf8");
const WORKFLOW = read(".github/workflows/close-linked-issues.yml");
const SCRIPT = WORKFLOW.split(/^ {10}script: \|\n/m)[1];
const AsyncFunction = (async () => {}).constructor;

const PR_NUMBER = 900;
const OPEN = { state: "open" };

/** Runs the workflow's script for a pull request with this description. `issues` maps a number to an issue. `prior` maps a number to comments already on it. */
async function merge(body, issues = {}, failing = {}, prior = {}) {
  const seen = { closed: [], comments: [], warnings: [] };
  const fail = (status) => Promise.reject(Object.assign(new Error("request failed"), { status }));
  const rest = {
    issues: {
      get: ({ issue_number }) => (issue_number in issues ? Promise.resolve({ data: issues[issue_number] }) : fail(404)),
      listComments: ({ issue_number }) => (failing.list ? fail(failing.list) : Promise.resolve({ data: prior[issue_number] ?? [] })),
      update: ({ issue_number, state, state_reason }) => {
        if (failing.update) return fail(failing.update);
        seen.closed.push({ issue_number, state, state_reason });
        return Promise.resolve({});
      },
      createComment: ({ issue_number, body: text }) => {
        if (failing.comment) return fail(failing.comment);
        seen.comments.push({ issue_number, text });
        return Promise.resolve({});
      },
    },
  };
  const context = { repo: { owner: "o", repo: "r" }, payload: { pull_request: { number: PR_NUMBER, body } } };
  const core = { info: () => {}, warning: (message) => seen.warnings.push(message) };
  const github = {
    rest,
    paginate: async (method, args) => (await method(args)).data,
  };
  await new AsyncFunction("github", "context", "core", SCRIPT)(github, context, core);
  return { ...seen, numbers: seen.closed.map((c) => c.issue_number) };
}

const allOpen = (...numbers) => Object.fromEntries(numbers.map((n) => [n, OPEN]));

describe("close-linked-issues workflow", function () {
  it("closes the issue named with Closes and leaves the one named with Relates to open", async function () {
    const { closed, comments, warnings } = await merge("## Related issues\n\nCloses #12\nRelates to #13\n", allOpen(12, 13));
    assert.deepEqual(closed, [{ issue_number: 12, state: "closed", state_reason: "completed" }]);
    assert.deepEqual(comments, [{ issue_number: 12, text: "Closed by #900" }]);
    assert.isEmpty(warnings);
  });

  it("closes every issue that has a line of its own", async function () {
    const { numbers } = await merge("Closes #1\nFixes #2\nResolves #3\n", allOpen(1, 2, 3));
    assert.deepEqual(numbers, [1, 2, 3]);
  });

  for (const line of ["close #7", "Closed #7", "fix #7", "FIXED #7", "resolve #7", "Resolved #7", "  Closes #7", "Closes #7.", "Closes #7\r"]) {
    it(`accepts ${JSON.stringify(line)}`, async function () {
      const { numbers } = await merge(line, allOpen(7));
      assert.deepEqual(numbers, [7]);
    });
  }

  for (const line of [
    "This closes #7 as well.",
    "- Closes #7",
    "> Closes #7",
    "Closes other/repo#7",
    "Closes https://github.com/o/r/issues/7",
    "Closes 7",
    "Part of #7",
    "Related to #7",
    "Encloses #7",
    "",
  ]) {
    it(`ignores ${JSON.stringify(line)}`, async function () {
      const { numbers, comments, warnings } = await merge(line, allOpen(7));
      assert.isEmpty([...numbers, ...comments, ...warnings]);
    });
  }

  it("reads one issue per line", async function () {
    const { numbers } = await merge("Closes #1, #2 and closes #3", allOpen(1, 2, 3));
    assert.deepEqual(numbers, [1]);
  });

  it("closes an issue named twice once", async function () {
    const { numbers, comments } = await merge("Closes #4\nFixes #4", allOpen(4));
    assert.deepEqual(numbers, [4]);
    assert.lengthOf(comments, 1);
  });

  it("copes with a pull request that has no description", async function () {
    const { numbers, warnings } = await merge(null);
    assert.isEmpty([...numbers, ...warnings]);
  });

  it("leaves a reopened issue open when this pull request already closed it", async function () {
    const { numbers, comments, warnings } = await merge("Closes #11", allOpen(11), {}, { 11: [{ body: "Closed by #900\n" }] });
    assert.isEmpty([...numbers, ...comments, ...warnings]);
  });

  it("closes an issue that an earlier pull request closed and a person reopened", async function () {
    const { numbers, comments, warnings } = await merge("Closes #11", allOpen(11), {}, { 11: [{ body: "Closed by #12" }] });
    assert.deepEqual(numbers, [11]);
    assert.deepEqual(comments, [{ issue_number: 11, text: "Closed by #900" }]);
    assert.isEmpty(warnings);
  });

  it("closes an issue whose comments only mention the marker", async function () {
    const { numbers, comments } = await merge("Closes #11", allOpen(11), {}, { 11: [{ body: "See Closed by #900 for the first try." }] });
    assert.deepEqual(numbers, [11]);
    assert.deepEqual(comments, [{ issue_number: 11, text: "Closed by #900" }]);
  });

  it("warns and does not close when the existing comments cannot be read", async function () {
    const { numbers, comments, warnings } = await merge("Closes #11", allOpen(11), { list: 403 });
    assert.isEmpty([...numbers, ...comments]);
    assert.deepEqual(warnings, ["#11 is not closed (403). Close it by hand."]);
  });

  it("leaves a closed issue and a pull request alone, without a comment", async function () {
    const { numbers, comments, warnings } = await merge("Closes #5\nCloses #6", {
      5: { state: "closed" },
      6: { state: "open", pull_request: {} },
    });
    assert.isEmpty([...numbers, ...comments, ...warnings]);
  });

  it("warns and names the issue when the token cannot close it", async function () {
    const { comments, warnings } = await merge("Closes #8", allOpen(8), { update: 403 });
    assert.isEmpty(comments);
    assert.deepEqual(warnings, ["#8 is not closed (403). Close it by hand."]);
  });

  it("carries on with the next issue when one cannot be read", async function () {
    const { numbers, warnings } = await merge("Closes #404\nCloses #9", allOpen(9));
    assert.deepEqual(numbers, [9]);
    assert.deepEqual(warnings, ["#404 is not closed (404). Close it by hand."]);
  });

  it("says that the issue is closed when only the comment fails", async function () {
    const { numbers, warnings } = await merge("Closes #10", allOpen(10), { comment: 403 });
    assert.deepEqual(numbers, [10]);
    assert.deepEqual(warnings, ["#10 is closed, but the comment naming #900 failed (403)."]);
  });

  it("runs only for a merged pull request, never one from Dependabot, with one write permission", function () {
    assert.include(WORKFLOW, "types: [closed]");
    assert.include(WORKFLOW, "if: github.event.pull_request.merged == true && github.event.pull_request.user.login != 'dependabot[bot]'");
    assert.notMatch(WORKFLOW, /^\s*pull_request_target:/m);
    assert.deepEqual(
      WORKFLOW.match(/^\s*[\w-]+: write$/gm).map((l) => l.trim()),
      ["issues: write"]
    );
  });

  it("finds nothing to close in the unedited pull request template", async function () {
    const { numbers, warnings } = await merge(read(".github/pull_request_template.md"), allOpen(123));
    assert.isEmpty([...numbers, ...warnings]);
  });
});
