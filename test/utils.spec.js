import { State } from "../src/components";
import { count, duplicates, isSupersetOf } from "../src/globals/globals";

import { assert } from "chai";

describe("globals helpers", function () {
  let q1, q2, q3;

  before(function () {
    q1 = new State("q1");
    q2 = new State("q2");
    q3 = new State("q3");
  });

  it("Should evaluate isSupersetOf", function () {
    const superset = new Set([q1, q2, q3]);
    const subset = new Set([q1, q2]);
    assert(isSupersetOf(superset, subset) === true);
    assert(isSupersetOf(subset, superset) === false);
  });

  it("Should evaluate count and duplicates", function () {
    assert.deepEqual(count(["a", "b", "a"]), { a: 2, b: 1 });
    assert.deepEqual(duplicates({ a: 2, b: 1 }), ["a"]);
  });
});
