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
