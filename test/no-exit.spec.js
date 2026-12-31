/** What test/helpers/noExit.js does to a test that ends the process, or that loses a failure. */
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

describe("a promise that fails while no test waits for it", function () {
  it("fails the run", function () {
    const failure = new Error("lost");
    assert.throws(() => process.emit("unhandledRejection", failure, Promise.resolve()), failure);
  });
});
