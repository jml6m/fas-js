import { NFA } from "../src/automata";
import { Alphabet, State, Transition } from "../src/components";
import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";

import { assert, expect } from "chai";

function endsInOne() {
  return createFSA(
    ["a", "b"],
    ["0"],
    [
      { from: "a", to: "b", input: "0" },
      { from: "b", to: "b", input: "0" },
    ],
    "a",
    ["b"]
  );
}

function epsilonToAccept() {
  return createFSA(
    ["s", "acc"],
    ["0"],
    [
      { from: "s", to: "acc", input: "" },
      { from: "s", to: "s", input: "0" },
      { from: "acc", to: "acc", input: "0" },
    ],
    "s",
    ["acc"]
  );
}

function names(machine) {
  return [...machine.getStates()].map((state) => state.name);
}

describe("a built automaton", function () {
  for (const build of [endsInOne, epsilonToAccept]) {
    describe(build.name, function () {
      it("is unchanged when a caller edits what a getter returns", function () {
        const machine = build();
        const before = simulateFSA("0", machine);
        const step = stepOnceFSA("0", machine.getStartState().name, machine);

        machine.getStates().clear();
        machine.getAcceptStates().clear();
        machine.getTFunc().clear();

        assert.strictEqual(simulateFSA("0", machine), before);
        assert.deepEqual(stepOnceFSA("0", machine.getStartState().name, machine), step);
        assert.deepEqual(names(machine), build === endsInOne ? ["a", "b"] : ["s", "acc"]);
        assert.deepEqual(
          [...machine.getAcceptStates()].map((state) => state.name),
          build === endsInOne ? ["b"] : ["acc"]
        );
        assert.isAbove(machine.getTFunc().size, 0);
      });

      it("shows a caller none of its state", function () {
        const machine = build();
        assert.deepEqual(Reflect.ownKeys(machine), []);
        assert.strictEqual(JSON.stringify(machine), "{}");
      });

      it("returns a new set on each call, with the same states", function () {
        const machine = build();
        const first = machine.getStates();
        const second = machine.getStates();
        assert.notStrictEqual(first, second);
        assert.deepEqual([...first], [...second]);
        assert.notStrictEqual(machine.getTFunc(), machine.getTFunc());
        assert.notStrictEqual(machine.getAcceptStates(), machine.getAcceptStates());
      });
    });
  }

  it("still finds the start state in the accept set when the start state accepts", function () {
    const machine = createFSA(["a"], ["0"], [{ from: "a", to: "a", input: "0" }], "a", ["a"]);
    assert.isTrue(machine.getAcceptStates().has(machine.getStartState()));
  });

  it("throws when a caller assigns to a state, a transition, or the alphabet", function () {
    const machine = endsInOne();
    const start = machine.getStartState();
    const transition = [...machine.getTFunc()][0];
    // Strict code throws. A sloppy caller would ignore the assignment, and the machine would stay as it was.
    function setName(state, name) {
      "use strict";
      state.name = name;
    }
    function setOrigin(edge, state) {
      "use strict";
      edge.origin = state;
    }
    function setDest(edge, state) {
      "use strict";
      edge.dest = state;
    }
    function setInput(edge, symbol) {
      "use strict";
      edge.input = symbol;
    }
    function pushSymbol(symbols, symbol) {
      "use strict";
      symbols.push(symbol);
    }
    function setSigma(alphabet, symbols) {
      "use strict";
      alphabet.sigma = symbols;
    }
    expect(() => setName(start, "z")).to.throw(TypeError);
    expect(() => setOrigin(transition, start)).to.throw(TypeError);
    expect(() => setDest(transition, start)).to.throw(TypeError);
    expect(() => setInput(transition, "1")).to.throw(TypeError);
    expect(() => pushSymbol(machine.getAlphabet().sigma, "1")).to.throw(TypeError);
    expect(() => setSigma(machine.getAlphabet(), ["1"])).to.throw(TypeError);
    assert.strictEqual(machine.getStartState().name, "a");
    assert.deepEqual(machine.getAlphabet().sigma, ["0"]);
    assert.strictEqual(simulateFSA("0", machine), true);
  });

  it("throws when a caller replaces a method", function () {
    for (const build of [endsInOne, epsilonToAccept]) {
      const machine = build();
      const before = simulateFSA("0", machine);
      const step = stepOnceFSA("0", machine.getStartState().name, machine);
      // Strict code throws. A sloppy caller would ignore the assignment, and the method would stay.
      function replace(name) {
        "use strict";
        machine[name] = function () {
          return new Set();
        };
      }
      for (const name of ["getStates", "getAlphabet", "getTFunc", "getStartState", "getAcceptStates", "generateDigraph", "getType"]) {
        expect(() => replace(name)).to.throw(TypeError);
      }
      assert.strictEqual(simulateFSA("0", machine), before);
      assert.deepEqual(stepOnceFSA("0", machine.getStartState().name, machine), step);
    }
  });

  it("ignores changes to the arrays passed to createFSA", function () {
    const states = ["a", "b"];
    const alphabet = ["0"];
    const transitions = [
      { from: "a", to: "b", input: "0" },
      { from: "b", to: "b", input: "0" },
    ];
    const accepts = ["b"];
    const machine = createFSA(states, alphabet, transitions, "a", accepts);
    states.push("c");
    alphabet.push("1");
    transitions.pop();
    accepts.push("a");
    assert.deepEqual(names(machine), ["a", "b"]);
    assert.deepEqual(machine.getAlphabet().sigma, ["0"]);
    assert.strictEqual(machine.getTFunc().size, 2);
    assert.deepEqual(
      [...machine.getAcceptStates()].map((state) => state.name),
      ["b"]
    );
  });

  it("leaves the alphabet passed to an NFA constructor without ε", function () {
    const q = new State("q");
    const given = new Alphabet("0");
    const nfa = new NFA(new Set([q]), given, new Set([new Transition(q, q, "0")]), q, new Set([q]));
    assert.deepEqual(given.sigma, ["0"]);
    assert.deepEqual(nfa.getAlphabet().sigma, ["0", ""]);
    assert.notStrictEqual(nfa.getAlphabet(), given);
  });
});
