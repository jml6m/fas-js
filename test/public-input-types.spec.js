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

    // A caller can reach the class of a machine through the machine
    const foreign = {
      "made with the class of a real one": (real) =>
        new real.constructor(real.getStates(), real.getAlphabet(), real.getTFunc(), real.getStartState(), real.getAcceptStates()),
      "of a class that extends the one behind DFA and NFA": (real) => {
        const FSA = Object.getPrototypeOf(real.constructor);
        class Fake extends FSA {
          constructor() {
            super({
              start: 0,
              accepts: new Set([0]),
              symbolNumber: () => 0,
              stateNumber: () => 0,
              statesAt: () => [{ name: "fake" }],
              edges: { symbolCount: 1, destinations: [0] },
            });
          }
          getType() {
            return "DFA";
          }
        }
        return new Fake();
      },
      "that inherits from a real one": (real) => Object.create(real),
      "that is a proxy of a real one": (real) => new Proxy(real, {}),
    };
    for (const [how, make] of Object.entries(foreign)) {
      it(`rejects a machine ${how}`, function () {
        const fake = make(machine());
        expect(() => simulateFSA("0", fake)).to.throw(TypeError, "[object Object]");
        expect(() => stepOnceFSA("0", "a", fake)).to.throw(TypeError, "[object Object]");
      });
    }

    it("still accepts a string word and a one-symbol step", function () {
      const dfa = machine();
      assert.isTrue(simulateFSA("0", dfa));
      assert.isTrue(simulateFSA(["0"], dfa));
      assert.equal(stepOnceFSA("0", "a", dfa), "a");
    });
  });
});
