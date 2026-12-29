import { assert } from "chai";

import { numbersOf } from "../src/automata/Automaton";
import * as source from "../src/modules";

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

function build({ states, alphabet, transitions, start, accepts }, { createFSA } = source) {
  return createFSA(states, alphabet, transitions, start, accepts);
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

  it("take no memory for what the place of an edge already says in a DFA", function () {
    const { edgeStart, edgeSymbol } = numbersOf(build(DFA)).edges;
    assert.isEmpty(edgeStart);
    assert.isEmpty(edgeSymbol);
  });

  it("cannot be reached as a table: nothing on the machine or its class gives it out", function () {
    const machine = build(NFA);
    assert.isEmpty(Reflect.ownKeys(machine));
    for (let type = Reflect.getPrototypeOf(machine).constructor; type !== Function.prototype; type = Reflect.getPrototypeOf(type)) {
      assert.sameMembers(Reflect.ownKeys(type), ["length", "name", "prototype"]);
    }
  });
});

// As when a program has two versions of fas-js installed: here the source and the built package
describe("a machine made by another copy of the library", function () {
  let built;

  before(async function () {
    built = await import("../lib/index.js");
  });

  it("is refused", function () {
    for (const [maker, runner] of [
      [source, built],
      [built, source],
    ]) {
      for (const machine of [build(DFA, maker), build(NFA, maker)]) {
        assert.throws(() => runner.simulateFSA("ab", machine), TypeError);
        assert.throws(() => runner.stepOnceFSA("a", "q1", machine), TypeError);
      }
    }
  });
});
