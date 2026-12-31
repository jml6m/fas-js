/**
 * Mocha loads this before the tests (the `test` script in package.json). A test that ends the process
 * ends the whole run with it: the tests after it never run, and with exit code 0 the run still passes.
 * The guard scripts end with process.exit(), so a test only has to call one directly.
 */
export const mochaHooks = {
  beforeAll() {
    process.exit = (code) => {
      throw new Error(`A test called process.exit(${code}), which would have ended the test run.`);
    };
  },
};

/**
 * A promise that fails while no test waits for it, such as after a forgotten `await`. Mocha passes it on
 * to the process, and does nothing more when nobody listens. Thrown here, it fails the run.
 */
process.on("unhandledRejection", (reason) => {
  throw reason;
});
