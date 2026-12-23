/**
 * Unit tests for scripts/check-src-lines.mjs.
 * The "only covering test is gone" case is a coverage map whose statement count is 0,
 * which is what the report holds after that test no longer runs the line.
 */
import { assert } from "chai";
import { findUncovered, hasExecutableCode, parseIgnore, runCheck, statementSource } from "../scripts/check-src-lines.mjs";

const ROOT = "/repo";
const SOURCE = "export function only(): number {\n  return 1;\n}\n";
const SRC = `${ROOT}/src/only.ts`;
const COVERAGE = `${ROOT}/coverage/coverage-final.json`;

function location(line, startColumn, endColumn) {
  return { start: { line, column: startColumn }, end: { line, column: endColumn } };
}

function coverageFor(source, statements) {
  const statementMap = {};
  const counts = {};
  statements.forEach((statement, index) => {
    statementMap[String(index)] = statement.location;
    counts[String(index)] = statement.hits;
  });
  return {
    [SRC]: { path: SRC, statementMap, s: counts, source },
  };
}

function capture() {
  const logs = [];
  const errors = [];
  let exitCode = null;
  return {
    log: (message) => logs.push(message),
    error: (message) => errors.push(message),
    exit: (code) => {
      exitCode = code;
    },
    logs,
    errors,
    get exitCode() {
      return exitCode;
    },
  };
}

describe("check-src-lines", function () {
  describe("hasExecutableCode", function () {
    it("rejects a closing brace", function () {
      assert.isFalse(hasExecutableCode("}"));
      assert.isFalse(hasExecutableCode("  }"));
    });

    it("keeps a return", function () {
      assert.isTrue(hasExecutableCode("    return undefined;"));
    });
  });

  describe("statementSource", function () {
    it("slices one line by column", function () {
      const lines = SOURCE.split("\n");
      assert.equal(statementSource(lines, location(2, 2, 11)), "return 1;");
    });
  });

  describe("parseIgnore", function () {
    it("accepts a reason and an issue", function () {
      const parsed = parseIgnore("// coverage:ignore-next-line — the trap throws, see #486");
      assert.deepEqual(parsed, { ok: true });
    });

    it("rejects a marker with no reason", function () {
      assert.deepEqual(parseIgnore("// coverage:ignore-next-line"), { ok: false });
    });

    it("rejects a reason that cites no issue", function () {
      assert.deepEqual(parseIgnore("// coverage:ignore-next-line — the trap throws"), { ok: false });
    });

    it("returns null for an ordinary line", function () {
      assert.isNull(parseIgnore("  return 1;"));
    });
  });

  describe("findUncovered", function () {
    it("names an uncovered return and skips the brace", function () {
      const map = coverageFor(SOURCE, [
        { location: location(2, 2, 11), hits: 0 },
        { location: location(3, 0, 1), hits: 0 },
      ]);
      assert.deepEqual(findUncovered(map[SRC], SOURCE), { gaps: [2], badIgnores: [] });
    });

    it("skips a line whose previous line has a valid ignore", function () {
      const source = "// coverage:ignore-next-line — the trap throws, see #486\n  return 1;\n";
      const map = coverageFor(source, [{ location: location(2, 2, 11), hits: 0 }]);
      assert.deepEqual(findUncovered(map[SRC], source), { gaps: [], badIgnores: [] });
    });

    it("still names the next uncovered line when only one line is ignored", function () {
      const source = "// coverage:ignore-next-line — the trap throws, see #486\n  return 1;\n  return 2;\n";
      const map = coverageFor(source, [
        { location: location(2, 2, 11), hits: 0 },
        { location: location(3, 2, 11), hits: 0 },
      ]);
      assert.deepEqual(findUncovered(map[SRC], source), { gaps: [3], badIgnores: [] });
    });

    it("reports an ignore that has no reason", function () {
      const source = "// coverage:ignore-next-line\n  return 1;\n";
      const map = coverageFor(source, [{ location: location(2, 2, 11), hits: 0 }]);
      assert.deepEqual(findUncovered(map[SRC], source), { gaps: [2], badIgnores: [1] });
    });

    it("omits a line the tests ran", function () {
      const map = coverageFor(SOURCE, [{ location: location(2, 2, 11), hits: 4 }]);
      assert.deepEqual(findUncovered(map[SRC], SOURCE), { gaps: [], badIgnores: [] });
    });
  });

  describe("runCheck", function () {
    function run(map) {
      const files = {
        [COVERAGE]: JSON.stringify(map),
        [SRC]: map[SRC].source,
      };
      const cap = capture();
      runCheck({
        coveragePath: COVERAGE,
        repoRoot: ROOT,
        readFile: (filePath) => {
          if (!(filePath in files)) throw new Error(`missing ${filePath}`);
          return files[filePath];
        },
        log: cap.log,
        error: cap.error,
        exit: cap.exit,
      });
      return cap;
    }

    it("fails and names the file and line when the only covering test is gone", function () {
      const map = coverageFor(SOURCE, [{ location: location(2, 2, 11), hits: 0 }]);
      const cap = run(map);
      assert.equal(cap.exitCode, 1);
      assert.isTrue(cap.errors.some((line) => line.includes("uncovered src/only.ts:2")));
    });

    it("passes when the only missed statement is a closing brace", function () {
      const map = coverageFor(SOURCE, [{ location: location(3, 0, 1), hits: 0 }]);
      const cap = run(map);
      assert.equal(cap.exitCode, 0, cap.errors.join("\n"));
    });

    it("fails and names an ignore comment that has no reason", function () {
      const source = "// coverage:ignore-next-line\n  return 1;\n";
      const map = coverageFor(source, [{ location: location(2, 2, 11), hits: 3 }]);
      const cap = run(map);
      assert.equal(cap.exitCode, 1);
      assert.isTrue(cap.errors.some((line) => line.includes("src/only.ts:1")));
    });

    it("fails when the coverage file is missing", function () {
      const cap = capture();
      runCheck({
        coveragePath: COVERAGE,
        repoRoot: ROOT,
        readFile: () => {
          throw new Error("ENOENT");
        },
        log: cap.log,
        error: cap.error,
        exit: cap.exit,
      });
      assert.equal(cap.exitCode, 1);
      assert.isTrue(cap.errors.some((line) => line.includes("missing")));
    });
  });
});
