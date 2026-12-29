/**
 * Reads by index or key that can find nothing there: what the library does in each case.
 */
import { assert } from "chai";

import { ErrorCode } from "../src/constants/errors";
import { createFSA, stepOnceFSA } from "../src/modules";

describe("A read that finds nothing", function () {
  describe("stepOnceFSA() on a DFA with an empty array of states", function () {
    let dfa;
    before(function () {
      dfa = createFSA(
        ["a", "b"],
        ["0"],
        [
          { from: "a", to: "b", input: "0" },
          { from: "b", to: "a", input: "0" },
        ],
        "a",
        ["b"]
      );
    });

    it("reports that the state is not one of the machine's", function () {
      assert.throws(() => stepOnceFSA("0", [], dfa), ErrorCode.INPUT_STATE_NOT_FOUND);
    });

    it("reports the missing state before a symbol outside the alphabet", function () {
      assert.throws(() => stepOnceFSA("x", [], dfa), ErrorCode.INPUT_STATE_NOT_FOUND);
    });
  });
});
