import { tableOf } from "../src/automata/DFA";
import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";
import { epsilonClosure, move, workspaceFor } from "../src/utils/TransitionLookup";

import { assert, expect } from "chai";

import { cases } from "./fixtures/lookup-oracle.js";

function build(item) {
  return createFSA(item.states, item.alphabet, item.transitions, item.start, item.accepts);
}

function invoke(machine, call) {
  if (call.op === "simulate") {
    return call.end ? simulateFSA(call.word, machine, false, true) : simulateFSA(call.word, machine);
  }
  if (call.op === "step") return stepOnceFSA(call.symbol, call.from, machine);
  let state = call.from;
  const steps = [];
  for (const symbol of call.symbols) {
    state = stepOnceFSA(symbol, state, machine);
    steps.push(state);
  }
  return steps;
}

// An NFA result is a set. The array that carries it has an order, and this test does not require one.
function sameResult(actual, expected) {
  if (typeof expected === "string" || typeof expected === "boolean") {
    assert.strictEqual(actual, expected);
    return;
  }
  assert.isArray(actual);
  assert.sameMembers(actual, expected);
}

function names(states) {
  return states.map((state) => state.name);
}

function moveFrom(machine, states, symbol) {
  const table = tableOf(machine);
  return names(move(table, states, symbol, workspaceFor(table)));
}

describe("transition lookup", function () {
  for (const item of cases) {
    it(item.name, function () {
      if (item.throws) {
        expect(() => build(item)).to.throw(item.throws);
        return;
      }
      const machine = build(item);
      for (const call of item.calls) {
        if (call.throws) expect(() => invoke(machine, call)).to.throw(call.throws);
        else if (call.op === "chain") {
          const steps = invoke(machine, call);
          assert.lengthOf(steps, call.steps.length);
          for (let index = 0; index < call.steps.length; index++) sameResult(steps[index], call.steps[index]);
        } else sameResult(invoke(machine, call), call.result);
      }
    });
  }

  it("agrees on the states an NFA reached, from both entry points", function () {
    const nfa = createFSA(
      ["q0", "q1"],
      ["a"],
      [
        { from: "q0", to: "q1,q0", input: "a" },
        { from: "q1", to: "q0", input: "a" },
        { from: "q0", to: "q0", input: "" },
      ],
      "q0",
      []
    );
    assert.sameMembers(stepOnceFSA("a", "q0", nfa), ["q0", "q1"]);
    assert.sameMembers(stepOnceFSA("a", stepOnceFSA("a", "q0", nfa), nfa), ["q0", "q1"]);
    assert.sameMembers(simulateFSA("aa", nfa, false, true), ["q0", "q1"]);
  });

  it("returns the accept states an accepted word reached", function () {
    const nfa = createFSA(
      ["q0", "q1"],
      ["a"],
      [
        { from: "q0", to: "q0,q1", input: "a" },
        { from: "q1", to: "q0,q1", input: "a" },
      ],
      "q0",
      ["q1", "q0"]
    );
    assert.sameMembers(simulateFSA("a", nfa, false, true), ["q1", "q0"]);
    assert.sameMembers(stepOnceFSA("a", "q0", nfa), ["q0", "q1"]);
  });

  it("keeps the transitions it compiled, including across a cleared getter", function () {
    const nfa = createFSA(
      ["q0", "q1"],
      ["a"],
      [
        { from: "q0", to: "q1", input: "a" },
        { from: "q1", to: "q0", input: "a" },
        { from: "q0", to: "q0", input: "" },
      ],
      "q0",
      ["q1"]
    );
    const first = stepOnceFSA("a", "q0", nfa);
    nfa.getTFunc().clear();
    assert.deepEqual(stepOnceFSA("a", "q0", nfa), first);
    assert.deepEqual(first, ["q1"]);
  });

  it("exposes closure and one move for subset construction", function () {
    const nfa = createFSA(
      ["q0", "q1", "q2"],
      ["a"],
      [
        { from: "q0", to: "q1", input: "" },
        { from: "q1", to: "q2", input: "" },
        { from: "q2", to: "q2", input: "a" },
      ],
      "q0",
      ["q2"]
    );
    const start = nfa.getStartState();
    const table = tableOf(nfa);
    assert.deepEqual(names(epsilonClosure(table, [start], workspaceFor(table))), ["q0", "q1", "q2"]);
    const q1 = [...nfa.getStates()].find((state) => state.name === "q1");
    assert.deepEqual(moveFrom(nfa, [q1], ""), ["q2"]);
    assert.deepEqual(moveFrom(nfa, [start], "a"), []);
  });

  it("creates and runs a 1,024-state NFA in seconds, not minutes", function () {
    this.timeout(60000);
    const count = 1024;
    const sigma = Array.from({ length: 16 }, (_, i) => `s${i}`);
    const transitions = [];
    for (let i = 0; i < count; i++) {
      sigma.forEach((input, k) => {
        transitions.push({ from: `q${i}`, to: `q${(i * 7 + k + 1) % count},q${(i * 3 + k) % count}`, input });
      });
      if (i % 10 === 0) transitions.push({ from: `q${i}`, to: `q${(i + 1) % count}`, input: "" });
    }
    const states = Array.from({ length: count }, (_, i) => `q${i}`);
    const word = Array.from({ length: 200 }, (_, i) => sigma[(i * 5) % sigma.length]);

    const started = performance.now();
    const nfa = createFSA(states, sigma, transitions, "q0", [`q${count - 1}`]);
    const accepted = simulateFSA(word, nfa);
    const elapsed = performance.now() - started;

    assert.isBoolean(accepted);
    assert.isBelow(elapsed, 10000);
  });
});
