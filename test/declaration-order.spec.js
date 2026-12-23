import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";

import { assert } from "chai";

describe("NFA declaration order", function () {
  it("returns the same declaration order from both entry points", function () {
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
    assert.deepEqual(stepOnceFSA("a", "q0", nfa), ["q0", "q1"]);
    assert.deepEqual(stepOnceFSA("a", stepOnceFSA("a", "q0", nfa), nfa), ["q0", "q1"]);
    assert.deepEqual(simulateFSA("aa", nfa, false, true), ["q0", "q1"]);
  });

  it("returns accepted states in accept-state declaration order", function () {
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
    assert.deepEqual(simulateFSA("a", nfa, false, true), ["q1", "q0"]);
    assert.deepEqual(stepOnceFSA("a", "q0", nfa), ["q0", "q1"]);
  });

  it("leaves a DFA end state as one name", function () {
    const dfa = createFSA(
      ["q0", "q1"],
      ["a"],
      [
        { from: "q0", to: "q1", input: "a" },
        { from: "q1", to: "q0", input: "a" },
      ],
      "q0",
      ["q1"]
    );
    assert.equal(simulateFSA("a", dfa, false, true), "q1");
    assert.equal(stepOnceFSA("a", "q0", dfa), "q1");
    assert.equal(simulateFSA("a", dfa), true);
    assert.equal(simulateFSA("", dfa), false);
  });
});
