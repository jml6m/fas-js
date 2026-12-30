/** requireFields(): a misspelled field in a file of test data is an error. */
import { assert } from "chai";

import { requireFields } from "./helpers/requireFields.js";

describe("requireFields()", function () {
  const check = (value) => requireFields(value, "a.json", ["about", "input"], ["note"]);

  it("returns the value when it has the required fields, with or without the optional ones", function () {
    for (const value of [
      { about: "x", input: 0 },
      { input: "", about: "x", note: null },
    ]) {
      assert.strictEqual(check(value), value);
    }
  });

  it("names every missing field", function () {
    assert.throws(() => check({ note: "x" }), "a.json has no about, input");
  });

  it("names every unknown field", function () {
    assert.throws(() => check({ about: "x", input: 0, notes: "x", output: 1 }), "a.json has an unknown field: notes, output");
  });

  it("does not take what every object has for a field", function () {
    assert.throws(() => requireFields({}, "a.json", ["constructor"]), "a.json has no constructor");
  });
});
