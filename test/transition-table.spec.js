import { createRequire } from "node:module";

import { assert } from "chai";

import { createFSA } from "../src/modules";

const require = createRequire(import.meta.url);

// Declared in an order that is neither by state nor by symbol
const DFA = {
  states: ["q0", "q1"],
  alphabet: ["a", "b"],
  transitions: [
    { from: "q1", to: "q0", input: "b" },
    { from: "q0", to: "q1", input: "b" },
    { from: "q1", to: "q1", input: "a" },
    { from: "q0", to: "q0", input: "a" },
  ],
  start: "q0",
  accepts: ["q1"],
};
const DFA_EDGES = ["q1 b q0", "q0 b q1", "q1 a q1", "q0 a q0"];

// ε-transitions between the others, several destinations at once, and one transition declared twice
const NFA = {
  states: ["q0", "q1", "q2"],
  alphabet: ["a", "b"],
  transitions: [
    { from: "q2", to: "q1,q0", input: "b" },
    { from: "q0", to: "q2", input: "" },
    { from: "q0", to: "q1", input: "a" },
    { from: "q2", to: "q2", input: "a" },
    { from: "q0", to: "q1", input: "a" },
    { from: "q1", to: "q0", input: "" },
    { from: "q0", to: "q0", input: "a" },
  ],
  start: "q0",
  accepts: ["q1"],
};
const NFA_EDGES = ["q2 b q1", "q2 b q0", "q0 ε q2", "q0 a q1", "q2 a q2", "q1 ε q0", "q0 a q0"];

function build({ states, alphabet, transitions, start, accepts }, create = createFSA) {
  return create(states, alphabet, transitions, start, accepts);
}

function edges(machine) {
  return [...machine.getTFunc()].map(({ origin, input, dest }) => `${origin.name} ${input || "ε"} ${dest.name}`);
}

describe("the transitions of a machine", function () {
  for (const [type, definition, expected] of [
    ["DFA", DFA, DFA_EDGES],
    ["NFA", NFA, NFA_EDGES],
  ]) {
    describe(type, function () {
      it("come back in the order they were declared, each one once", function () {
        assert.deepEqual(edges(build(definition)), expected);
      });

      it("are new objects on each call, with the machine's own states in them", function () {
        const machine = build(definition);
        const [first] = machine.getTFunc();
        const [again] = machine.getTFunc();
        assert.notStrictEqual(first, again);
        assert.deepEqual(first, again);
        assert.strictEqual(first.origin, again.origin);
        for (const { origin, dest } of machine.getTFunc()) {
          assert.isTrue(machine.getStates().has(origin));
          assert.isTrue(machine.getStates().has(dest));
        }
      });

      it("are frozen, and clearing the returned set does not change the machine", function () {
        const machine = build(definition);
        for (const transition of machine.getTFunc()) assert.isFrozen(transition);
        machine.getTFunc().clear();
        assert.deepEqual(edges(machine), expected);
      });
    });
  }

  it("cannot be reached as a table: nothing on the machine or its class gives it out", function () {
    const machine = build(NFA);
    assert.isEmpty(Reflect.ownKeys(machine));
    for (let type = Reflect.getPrototypeOf(machine).constructor; type !== Function.prototype; type = Reflect.getPrototypeOf(type)) {
      assert.sameMembers(Reflect.ownKeys(type), ["length", "name", "prototype"]);
    }
  });
});

describe("a machine made by the other build of the package", function () {
  let esm, cjs;

  before(async function () {
    esm = await import("../lib/index.js");
    cjs = require("../lib/index.cjs");
  });

  it("simulates and steps with the same results", function () {
    for (const [make, run] of [
      ["esm", "cjs"],
      ["cjs", "esm"],
    ]) {
      const builds = { esm, cjs };
      const dfa = build(DFA, builds[make].createFSA);
      const nfa = build(NFA, builds[make].createFSA);
      const { simulateFSA, stepOnceFSA } = builds[run];
      assert.strictEqual(simulateFSA("aba", dfa, false, true), "q1");
      assert.strictEqual(stepOnceFSA("b", "q1", dfa), "q0");
      assert.sameMembers(simulateFSA("ab", nfa, false, true), ["q1"]);
      assert.sameMembers(stepOnceFSA("a", ["q1"], nfa), ["q0", "q1", "q2"]);
    }
  });
});
