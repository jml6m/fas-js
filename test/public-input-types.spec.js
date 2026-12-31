import { assert, expect } from "chai";
import { ErrorCode } from "../src/constants/errors";
import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";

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

    it("rejects an alphabet that is neither a string nor an array, and names it", function () {
      for (const value of [null, undefined, 0, () => {}]) {
        expect(() => createFSA(["a"], value, [transition], "a", [])).to.throw(TypeError, String(value));
      }
    });

    it("rejects null transitions before reading a field", function () {
      expect(() => createFSA(["a"], "0", null, "a", ["a"])).to.throw(TypeError, "null");
    });

    it("reports a wrong type or a missing transition field before a broken rule", function () {
      const twice = ["a", "a"];
      expect(() => createFSA(["a"], ["0"], [transition], "a", twice)).to.throw(ErrorCode.DUPLICATE_STATE_NAMES);
      expect(() => createFSA(twice, ["0"], [transition], 1, ["a"])).to.throw(TypeError, "1");
      expect(() => createFSA(twice, ["0"], [transition], "a", [null])).to.throw(TypeError, "null");
      expect(() => createFSA(twice, ["0"], [{ from: "a", to: "a" }], "a", ["a"])).to.throw(ErrorCode.INVALID_TRANSITION_OBJECT);
    });

    it("still reports a missing transition field as E-011", function () {
      expect(() => createFSA(["a"], "0", {}, "a", ["a"])).to.throw(ErrorCode.INVALID_TRANSITION_OBJECT);
      for (const field of ["from", "to", "input"]) {
        const { [field]: _missing, ...rest } = transition;
        expect(() => createFSA(["a"], "0", [rest], "a", ["a"]), field).to.throw(ErrorCode.INVALID_TRANSITION_OBJECT);
      }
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

    for (const value of [0, 1, "", "false", null, []]) {
      it(`rejects ${JSON.stringify(value)} as a flag`, function () {
        const dfa = machine();
        expect(() => simulateFSA("0", dfa, value)).to.throw(TypeError);
        expect(() => simulateFSA("0", dfa, false, value)).to.throw(TypeError);
        expect(() => stepOnceFSA("0", "a", dfa, value)).to.throw(TypeError);
      });
    }

    it("takes undefined as a flag that is left out", function () {
      const dfa = machine();
      assert.isTrue(simulateFSA("0", dfa, undefined, undefined));
      assert.equal(stepOnceFSA("0", "a", dfa, undefined), "a");
    });

    it("rejects a value that is not an automaton before reading it", function () {
      expect(() => simulateFSA("0", null)).to.throw(TypeError, "null");
      expect(() => simulateFSA("0", {})).to.throw(TypeError, "[object Object]");
      expect(() => stepOnceFSA("0", "a", null)).to.throw(TypeError, "null");
      expect(() => stepOnceFSA("0", "a", {})).to.throw(TypeError, "[object Object]");
    });

    for (const kind of ["DFA", "NFA"]) {
      it(`rejects an object that createFSA did not make, also when its class is called ${kind} and has every method`, function () {
        const real = machine();
        const lookAlike = new { [kind]: class {} }[kind]();
        for (const method of ["getStates", "getAlphabet", "getTFunc", "getStartState", "getAcceptStates", "getType"]) {
          lookAlike[method] = () => real[method]();
        }
        assert.equal(lookAlike.constructor.name, kind);
        expect(() => simulateFSA("0", lookAlike)).to.throw(TypeError);
        expect(() => stepOnceFSA("0", "a", lookAlike)).to.throw(TypeError);
      });
    }

    const partsOf = (real) => [real.getStates(), real.getAlphabet(), real.getTFunc(), real.getStartState(), real.getAcceptStates()];
    const NOT_CREATED = {
      "a proxy of a machine": (real) => new Proxy(real, {}),
      "an object that inherits from a machine": (real) => Object.create(real),
      "a machine made with the class of a real one": (real) => new real.constructor(...partsOf(real)),
      "a machine of a class that extends it": (real) => new (class extends real.constructor {})(...partsOf(real)),
    };
    const KINDS = { DFA: machine(), NFA: createFSA(["a"], ["0"], [{ ...transition, input: "" }], "a", ["a"]) };
    for (const [what, make] of Object.entries(NOT_CREATED)) {
      for (const [kind, real] of Object.entries(KINDS)) {
        it(`rejects ${what} (${kind}) with the message of any wrong value`, function () {
          const value = make(real);
          expect(() => simulateFSA("0", value)).to.throw(TypeError, /^\[object Object\]$/);
          expect(() => stepOnceFSA("0", "a", value)).to.throw(TypeError, /^\[object Object\]$/);
        });
      }
    }

    it("still accepts a string word and a one-symbol step", function () {
      const dfa = machine();
      assert.isTrue(simulateFSA("0", dfa));
      assert.isTrue(simulateFSA(["0"], dfa));
      assert.equal(stepOnceFSA("0", "a", dfa), "a");
    });
  });
});
