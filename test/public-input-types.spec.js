import { ErrorCode } from "../src/constants/errors";
import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";
import { assert, expect } from "chai";

describe("public input types (#543)", function () {
  const transition = { from: "a", to: "a", input: "0" };
  const machine = () => createFSA(["a"], ["0"], [transition], "a", ["a"]);

  describe("createFSA rejects a non-string", function () {
    const bad = [1, null, undefined, true, new String("a")];

    for (const value of bad) {
      it(`rejects ${String(value)} as a state name, symbol, transition field, or accept name`, function () {
        expect(() => createFSA([value], ["0"], [transition], "a", [])).to.throw(TypeError, String(value));
        expect(() => createFSA(["a"], [value], [transition], "a", [])).to.throw(TypeError, String(value));
        expect(() => createFSA(["a"], ["0"], [{ from: value, to: "a", input: "0" }], "a", [])).to.throw(TypeError, String(value));
        expect(() => createFSA(["a"], ["0"], [{ from: "a", to: value, input: "0" }], "a", [])).to.throw(TypeError, String(value));
        expect(() => createFSA(["a"], ["0"], [{ from: "a", to: "a", input: value }], "a", [])).to.throw(TypeError, String(value));
        expect(() => createFSA(["a"], ["0"], [transition], "a", [value])).to.throw(TypeError, String(value));
      });
    }

    it("rejects null transitions before reading a field", function () {
      expect(() => createFSA(["a"], "0", null, "a", ["a"])).to.throw(TypeError, "null");
    });

    it("still reports a missing transition field as E-011", function () {
      expect(() => createFSA(["a"], "0", {}, "a", ["a"])).to.throw(ErrorCode.INVALID_TRANSITION_OBJECT);
      expect(() => createFSA(["a"], "0", [{ from: "a", to: "a" }], "a", ["a"])).to.throw(ErrorCode.INVALID_TRANSITION_OBJECT);
    });

    it("still accepts a string, including the empty symbol on an NFA", function () {
      const nfa = createFSA(["a", "b"], ["0"], [{ from: "a", to: "b", input: "" }], "a", ["b"]);
      assert.equal(nfa.getType(), "NFA");
      assert.isTrue(simulateFSA("", nfa));
    });
  });

  describe("simulateFSA and stepOnceFSA reject a non-string and a non-automaton", function () {
    it("rejects a word or symbol that is not a string", function () {
      const dfa = machine();
      expect(() => simulateFSA(1, dfa)).to.throw(TypeError, "1");
      expect(() => simulateFSA([1], dfa)).to.throw(TypeError, "1");
      expect(() => simulateFSA(["0", null], dfa)).to.throw(TypeError, "null");
      expect(() => stepOnceFSA(1, "a", dfa)).to.throw(TypeError, "1");
      expect(() => stepOnceFSA("0", 1, dfa)).to.throw(TypeError, "1");
      expect(() => stepOnceFSA("0", [1], dfa)).to.throw(TypeError, "1");
    });

    it("rejects a value that is not an automaton before reading it", function () {
      expect(() => simulateFSA("0", null)).to.throw(TypeError, "null");
      expect(() => simulateFSA("0", {})).to.throw(TypeError);
      expect(() => stepOnceFSA("0", "a", null)).to.throw(TypeError, "null");
      expect(() => stepOnceFSA("0", "a", {})).to.throw(TypeError);
    });

    it("still accepts a string word and a one-symbol step", function () {
      const dfa = machine();
      assert.isTrue(simulateFSA("0", dfa));
      assert.isTrue(simulateFSA(["0"], dfa));
      assert.equal(stepOnceFSA("0", "a", dfa), "a");
    });
  });
});
