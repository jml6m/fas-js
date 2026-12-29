import { count, duplicates } from "../src/globals/globals";

import { assert } from "chai";

describe("globals helpers", function () {
  it("Should evaluate count and duplicates", function () {
    assert.deepEqual(count(["a", "b", "a"]), { a: 2, b: 1 });
    assert.deepEqual(duplicates({ a: 2, b: 1 }), ["a"]);
  });
});
