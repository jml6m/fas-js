/**
 * fixtureNames(): test data whose files don't match up is an error, never a skipped case.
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
    mkdirSync(join(folder, "inputs"));
    mkdirSync(join(folder, "outputs"));
  });

  afterEach(function () {
    rmSync(folder, { recursive: true, force: true });
  });

  const names = (...files) => {
    for (const file of files) writeFileSync(join(folder, file), "");
    return fixtureNames(folder, { inputs: ".json", outputs: ".txt" });
  };

  it("returns each name once, sorted", function () {
    assert.deepEqual(names("inputs/b.json", "outputs/a.txt", "outputs/b.txt", "inputs/a.json"), ["a", "b"]);
  });

  it("keeps a dot inside a name", function () {
    assert.deepEqual(names("inputs/v1.2.json", "outputs/v1.2.txt"), ["v1.2"]);
  });

  it("refuses a case without one of its files, whichever it is", function () {
    assert.throws(() => names("inputs/a.json", "outputs/a.txt", "inputs/b.json"), "outputs/b.txt is missing");
    assert.throws(() => names("outputs/b.txt", "outputs/c.txt"), "inputs/c.json is missing");
  });

  it("takes names that differ only in letter case as two cases", function () {
    assert.throws(() => names("inputs/a.json", "outputs/A.txt"), "inputs/A.json is missing; outputs/a.txt is missing");
  });

  it("refuses a file in the wrong folder", function () {
    assert.throws(() => names("inputs/a.json", "inputs/a.txt"), "inputs/a.txt is not a .json file; outputs/a.txt is missing");
  });

  it("refuses anything next to the folders", function () {
    assert.throws(() => names("inputs/a.json", "outputs/a.txt", "a.json"), "a.json is not one of the folders inputs, outputs");
    rmSync(join(folder, "a.json"));
    mkdirSync(join(folder, "more"));
    assert.throws(() => names(), "more is not one of the folders inputs, outputs");
  });

  it("refuses data without any case, which would generate no tests", function () {
    assert.throws(() => names(), "there are no cases");
  });

  it("refuses data without one of the folders", function () {
    rmSync(join(folder, "outputs"), { recursive: true });
    assert.throws(() => names("inputs/a.json"), "ENOENT");
  });
});
