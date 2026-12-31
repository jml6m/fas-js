/**
 * Workflow tests: stepping through a word gives the same as running it. generated-input.spec.js has the
 * same rule for generated machines.
 */
import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";

import { assert } from "chai";

describe("Step vs simulate equivalence", function () {
  const endsInOne = createFSA(
    ["q1", "q2"],
    "01",
    [
      { from: "q1", to: "q2", input: "1" },
      { from: "q2", to: "q1", input: "0" },
      { from: "q2", to: "q2", input: "1" },
      { from: "q1", to: "q1", input: "0" },
    ],
    "q1",
    ["q2"]
  );

  it("iterating stepOnceFSA agrees with simulateFSA for a DFA", function () {
    const inputs = ["", "0", "1", "101", "10101", "0110"];

    for (const w of inputs) {
      let state = endsInOne.getStartState().name;

      for (const sym of w) {
        state = stepOnceFSA(sym, state, endsInOne);
      }

      const steppedAccepted = endsInOne.getAcceptStates().has([...endsInOne.getStates()].find((s) => s.name === state));
      const simulatedAccepted = simulateFSA(w, endsInOne);
      const simulatedEnd = simulateFSA(w, endsInOne, false, true);

      assert.equal(simulatedAccepted, steppedAccepted, `acceptance for "${w}"`);
      assert.equal(simulatedEnd, state, `end state for "${w}"`);
    }
  });
});

describe("NFA step-through workflows (#demo)", function () {
  const nfaOneNearEnd = createFSA(
    ["q1", "q2", "q3", "q4"],
    "01",
    [
      { from: "q1", to: "q1", input: "0" },
      { from: "q1", to: "q1,q2", input: "1" },
      { from: "q2", to: "q3", input: "0" },
      { from: "q2", to: "q3", input: "1" },
      { from: "q2", to: "q3", input: "" },
      { from: "q3", to: "q4", input: "0" },
      { from: "q3", to: "q4", input: "1" },
    ],
    "q1",
    ["q4"]
  );

  function sortStates(states) {
    return [...states].sort();
  }

  it("stepOnceFSA traces superposition for input 100", function () {
    assert.equal(nfaOneNearEnd.getType(), "NFA");

    let state = stepOnceFSA("1", "q1", nfaOneNearEnd);
    assert.deepEqual(sortStates(state), ["q1", "q2", "q3"]);

    state = stepOnceFSA("0", state, nfaOneNearEnd);
    assert.deepEqual(sortStates(state), ["q1", "q3", "q4"]);

    state = stepOnceFSA("0", state, nfaOneNearEnd);
    assert.deepEqual(sortStates(state), ["q1", "q4"]);

    assert.isTrue(simulateFSA("100", nfaOneNearEnd));
    assert.deepEqual(simulateFSA("100", nfaOneNearEnd, false, true), ["q4"]);
  });

  it("iterating stepOnceFSA agrees with simulateFSA acceptance", function () {
    const words = ["", "1", "10", "100", "101", "000", "110"];

    for (const word of words) {
      let state = [nfaOneNearEnd.getStartState().name];

      for (const symbol of word) {
        state = stepOnceFSA(symbol, state, nfaOneNearEnd);
      }

      const steppedAccepted = Array.isArray(state) && state.some((name) => name === "q4");
      const simulatedAccepted = simulateFSA(word, nfaOneNearEnd);

      assert.equal(simulatedAccepted, steppedAccepted, `acceptance for "${word}"`);
    }
  });
});
