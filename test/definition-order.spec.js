/**
 * toDefinition() gives the same definition however the machine was declared: every list in it is sorted.
 */
import { assert } from "chai";

import { ErrorCode } from "../src/constants/errors";
import { RegularLanguage } from "../src/languages/RegularLanguage";
import { createFSA } from "../src/modules";

describe("toDefinition() on a machine declared out of order", function () {
  let definition;
  before(function () {
    const machine = createFSA(
      ["q2", "q0", "q1"],
      ["b", "a"],
      [
        { from: "q2", to: "q1", input: "b" },
        { from: "q0", to: "q2,q0", input: "b" },
        { from: "q0", to: "q1", input: "a" },
        { from: "q1", to: "q2", input: "" },
        { from: "q0", to: "q1", input: "b" },
      ],
      "q0",
      ["q2", "q1"]
    );
    definition = RegularLanguage.fromAutomaton(machine).toDefinition();
  });

  it("sorts the states, the alphabet and the accept states by name", function () {
    assert.deepEqual(definition.states, ["q0", "q1", "q2"]);
    assert.deepEqual(definition.alphabet, ["a", "b"]);
    assert.deepEqual(definition.accepts, ["q1", "q2"]);
    assert.equal(definition.start, "q0");
  });

  it("gives one transition per origin and symbol, sorted by origin, then symbol (ε first), with its destinations sorted by name", function () {
    assert.deepEqual(definition.transitions, [
      { from: "q0", to: "q1", input: "a" },
      { from: "q0", to: "q0,q1,q2", input: "b" },
      { from: "q1", to: "q2", input: "" },
      { from: "q2", to: "q1", input: "b" },
    ]);
  });

  it("keeps only the ε-transition that was declared", function () {
    assert.deepEqual(
      definition.transitions.filter((transition) => transition.input === ""),
      [{ from: "q1", to: "q2", input: "" }]
    );
  });
});

describe("toDefinition() on a DFA", function () {
  it("sorts a complete transition list and does not use the empty string", function () {
    const machine = createFSA(
      ["q1", "q0"],
      ["b", "a"],
      [
        { from: "q1", to: "q0", input: "b" },
        { from: "q0", to: "q1", input: "a" },
        { from: "q1", to: "q1", input: "a" },
        { from: "q0", to: "q0", input: "b" },
      ],
      "q0",
      ["q1"]
    );
    const definition = RegularLanguage.fromAutomaton(machine).toDefinition();

    assert.deepEqual(definition.states, ["q0", "q1"]);
    assert.deepEqual(definition.alphabet, ["a", "b"]);
    assert.deepEqual(definition.transitions, [
      { from: "q0", to: "q1", input: "a" },
      { from: "q0", to: "q0", input: "b" },
      { from: "q1", to: "q1", input: "a" },
      { from: "q1", to: "q0", input: "b" },
    ]);
    assert.deepEqual(
      definition.transitions.filter((transition) => transition.input === ""),
      []
    );
  });

  it("refuses a missing state and symbol instead of storing an empty-string transition", function () {
    assert.throws(
      () =>
        createFSA(
          ["q0", "q1"],
          ["a", "b"],
          [
            { from: "q0", to: "q1", input: "a" },
            { from: "q0", to: "q0", input: "b" },
            { from: "q1", to: "q0", input: "b" },
          ],
          "q0",
          ["q1"]
        ),
      ErrorCode.MISSING_REQUIRED_TRANSITION
    );
  });
});
