/**
 * toDefinition() gives the same definition however the machine was declared: every list in it is sorted.
 */
import { assert } from "chai";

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
});
