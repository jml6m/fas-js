/**
 * Stepping an NFA by hand. A step on the empty string first shows the states before any symbol is
 * read. The word is accepted when any active state after the last symbol is an accept state.
 */
import { assert } from "chai";

import { ErrorCode } from "../src/constants/errors";
import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";

// The start state is not an accept state: the empty word is accepted through its ε-transitions
const startsWithEpsilon = createFSA(
  ["a", "b", "c", "d"],
  "0",
  [
    { from: "a", to: "b", input: "" },
    { from: "b", to: "c", input: "" },
    { from: "b", to: "d", input: "0" },
  ],
  "a",
  ["c", "d"]
);

const readmeNfa = createFSA(
  ["q1", "q2", "q3", "q4"],
  "01",
  [
    { from: "q1", to: "q1", input: "0" },
    { from: "q1", to: "q1,q2", input: "1" },
    { from: "q2", to: "q3", input: "0" },
    { from: "q2", to: "q3", input: "" },
    { from: "q3", to: "q4", input: "1" },
    { from: "q4", to: "q4", input: "0" },
    { from: "q4", to: "q4", input: "1" },
  ],
  "q1",
  ["q3", "q4"]
);

// Each word with the active states after the first step and after each of its symbols
const CASES = [
  { name: "ε-transitions at the start", fsa: startsWithEpsilon, start: "a", word: "", active: [["a", "b", "c"]], accepted: true },
  { name: "ε-transitions at the start", fsa: startsWithEpsilon, start: "a", word: "0", active: [["a", "b", "c"], ["d"]], accepted: true },
  { name: "ε-transitions at the start", fsa: startsWithEpsilon, start: "a", word: "00", active: [["a", "b", "c"], ["d"], []], accepted: false },
  { name: "ε-transitions at the start", fsa: startsWithEpsilon, start: "a", word: "000", active: [["a", "b", "c"], ["d"], [], []], accepted: false },
  { name: "the README machine", fsa: readmeNfa, start: "q1", word: "0", active: [["q1"], ["q1"]], accepted: false },
  {
    name: "the README machine",
    fsa: readmeNfa,
    start: "q1",
    word: "011",
    active: [["q1"], ["q1"], ["q1", "q2", "q3"], ["q1", "q2", "q3", "q4"]],
    accepted: true,
  },
  {
    name: "the README machine",
    fsa: readmeNfa,
    start: "q1",
    word: "0100",
    active: [["q1"], ["q1"], ["q1", "q2", "q3"], ["q1", "q3"], ["q1"]],
    accepted: false,
  },
];

describe("stepping an NFA by hand", function () {
  for (const { name, fsa, start, word, active, accepted } of CASES) {
    it(`${name}: "${word}" is ${accepted ? "accepted" : "rejected"}, as simulateFSA says`, function () {
      const steps = [stepOnceFSA("", start, fsa)];
      for (const symbol of word) steps.push(stepOnceFSA(symbol, steps.at(-1), fsa));
      for (const [index, states] of active.entries()) assert.sameMembers(steps[index], states, `after ${index} symbols`);
      assert.lengthOf(steps, active.length);

      const acceptNames = [...fsa.getAcceptStates()].map((state) => state.name);
      assert.equal(
        steps.at(-1).some((state) => acceptNames.includes(state)),
        accepted
      );
      assert.equal(simulateFSA(word, fsa), accepted);
    });
  }

  it("ends in the same states without the step on the empty string, when the word has a symbol", function () {
    for (const { fsa, start, word, active } of CASES.filter((testCase) => testCase.word !== "")) {
      let states = start;
      for (const symbol of word) states = stepOnceFSA(symbol, states, fsa);
      assert.sameMembers(states, active.at(-1), `"${word}"`);
    }
  });

  it("follows the ε-transitions out of the given state before it reads a symbol", function () {
    assert.deepEqual(stepOnceFSA("0", "a", startsWithEpsilon), ["d"]);
  });

  it("a DFA has no such step: the empty string throws E-009", function () {
    const dfa = createFSA(["q1"], "0", [{ from: "q1", to: "q1", input: "0" }], "q1", ["q1"]);
    assert.throws(() => stepOnceFSA("", "q1", dfa), ErrorCode.INVALID_INPUT_CHAR);
  });
});
