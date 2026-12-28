/**
 * fixtureNames(): a folder of test data whose files don't match up is an error, never a skipped case.
 */
import { assert } from "chai";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { fixtureNames } from "./helpers/fixtureNames.js";

describe("fixtureNames()", function () {
  let folder;

  beforeEach(function () {
    folder = mkdtempSync(join(tmpdir(), "fas-js-fixtures-"));
  });

  afterEach(function () {
    rmSync(folder, { recursive: true, force: true });
  });

  const names = (...files) => {
    for (const file of files) writeFileSync(join(folder, file), "");
    return fixtureNames(folder, [".json", ".dot"]);
  };

  it("returns each name once, sorted", function () {
    assert.deepEqual(names("b.json", "a.dot", "b.dot", "a.json"), ["a", "b"]);
  });

  it("keeps a dot inside a name", function () {
    assert.deepEqual(names("v1.2.json", "v1.2.dot"), ["v1.2"]);
  });

  it("refuses a case without one of its files, whichever it is", function () {
    assert.throws(() => names("a.json", "a.dot", "b.json"), "b.dot is missing");
    assert.throws(() => names("b.dot", "c.dot"), "c.json is missing");
  });

  it("takes names that differ only in letter case as two cases", function () {
    assert.throws(() => names("a.json", "A.dot"), "A.json is missing; a.dot is missing");
  });

  it("refuses any other file or folder", function () {
    assert.throws(() => names("a.json", "a.dot", "a.txt"), "a.txt is not a .json or .dot file");
    mkdirSync(join(folder, "more"));
    assert.throws(() => names(), "more is not a .json or .dot file");
  });

  it("names every problem at once", function () {
    assert.throws(() => names("a.json", "b.dot", "notes.md"), "notes.md is not a .json or .dot file; a.dot is missing; b.json is missing");
  });

  it("refuses an empty folder, which would generate no tests", function () {
    assert.throws(() => names(), "there are no cases");
  });
});
