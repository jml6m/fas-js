/**
 * Reads by index or key that can find nothing there: what the library does in each case.
 */
import { assert } from "chai";

import { ErrorCode } from "../src/constants/errors";
import { RegularLanguage } from "../src/languages/RegularLanguage";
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

  describe("toDefinition() with a state name that holds a NUL character", function () {
    it("gives each transition its own origin and symbol", function () {
      const machine = createFSA(
        ["q\0x", "r"],
        ["0"],
        [
          { from: "q\0x", to: "r", input: "0" },
          { from: "r", to: "r", input: "0" },
        ],
        "q\0x",
        ["r"]
      );

      assert.deepEqual(RegularLanguage.fromAutomaton(machine).toDefinition().transitions, [
        { from: "q\0x", to: "r", input: "0" },
        { from: "r", to: "r", input: "0" },
      ]);
    });

    it("keeps apart two origins that differ only in where the NUL character is", function () {
      const machine = createFSA(
        ["a\0", "a", "end"],
        ["b", "\0b"],
        [
          { from: "a\0", to: "end", input: "b" },
          { from: "a", to: "a\0", input: "\0b" },
          { from: "end", to: "end", input: "" },
        ],
        "a",
        ["end"]
      );

      assert.sameDeepMembers(RegularLanguage.fromAutomaton(machine).toDefinition().transitions, [
        { from: "a", to: "a\0", input: "\0b" },
        { from: "a\0", to: "end", input: "b" },
        { from: "end", to: "end", input: "" },
      ]);
    });
  });
});
