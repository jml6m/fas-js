/** What test/helpers/noExit.js does to a test that ends the process. */
import { assert } from "chai";
import { mochaHooks } from "./helpers/noExit.js";

describe("process.exit() in a test", function () {
  it("fails that test, and the run goes on", function () {
    // Under `npm test` this is already the replacement, and it has to be there for the tests that follow
    const { exit } = process;
    mochaHooks.beforeAll();
    try {
      assert.throws(() => process.exit(0), "process.exit(0)");
    } finally {
      process.exit = exit;
    }
  });
});
