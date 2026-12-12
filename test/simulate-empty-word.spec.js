/**
 * The empty word ε, passed as "" or as []: the machine reads nothing.
 *   - A DFA accepts ε exactly when its start state is an accept state.
 *   - An NFA accepts ε exactly when the ε-closure of its start state holds an accept state.
 * Each machine below states its expected answers as written values, worked out from those two rules.
 * The empty word is an input; passing no word at all (undefined, null) is not, and is refused.
 */
import { assert } from "chai";

import { createFSA, simulateFSA } from "../src/modules";

// `end` is what returnEndState gives: the DFA's state, or the NFA's accept states reached (all states reached when it rejects)
const CASES = [
  {
    name: "a DFA whose start state accepts",
    fsa: () => createFSA(["s"], ["a"], [{ from: "s", to: "s", input: "a" }], "s", ["s"]),
    accepts: true,
    end: "s",
  },
  {
    name: "a DFA whose start state rejects",
    fsa: () => createFSA(["s"], ["a"], [{ from: "s", to: "s", input: "a" }], "s", []),
    accepts: false,
    end: "s",
  },
  {
    name: "a DFA whose only accept state is one symbol away",
    fsa: () =>
      createFSA(
        ["s", "t"],
        ["a"],
        [
          { from: "s", to: "t", input: "a" },
          { from: "t", to: "t", input: "a" },
        ],
        "s",
        ["t"]
      ),
    accepts: false,
    end: "s",
  },
  {
    name: "an NFA whose start state reaches an accept state by ε",
    fsa: () => createFSA(["s", "acc"], ["a"], [{ from: "s", to: "acc", input: "" }], "s", ["acc"]),
    accepts: true,
    end: ["acc"],
  },
  {
    name: "an NFA whose start state reaches an accept state by two ε",
    fsa: () =>
      createFSA(
        ["s", "m", "acc"],
        ["a"],
        [
          { from: "s", to: "m", input: "" },
          { from: "m", to: "acc", input: "" },
        ],
        "s",
        ["acc"]
      ),
    accepts: true,
    end: ["acc"],
  },
  {
    name: "an NFA whose ε-transitions form a loop through an accept state",
    fsa: () =>
      createFSA(
        ["s", "m"],
        ["a"],
        [
          { from: "s", to: "m", input: "" },
          { from: "m", to: "s", input: "" },
        ],
        "s",
        ["m"]
      ),
    accepts: true,
    end: ["m"],
  },
  {
    name: "an NFA whose start state is its accept state",
    fsa: () => createFSA(["s", "t"], ["a"], [{ from: "s", to: "s,t", input: "a" }], "s", ["s"]),
    accepts: true,
    end: ["s"],
  },
  {
    name: "an NFA that needs a symbol to accept",
    fsa: () => createFSA(["s", "t"], ["a"], [{ from: "s", to: "s,t", input: "a" }], "s", ["t"]),
    accepts: false,
    end: ["s"],
  },
  {
    name: "an NFA with ε out of the start state that still needs a symbol",
    fsa: () =>
      createFSA(
        ["s", "m", "acc"],
        ["a"],
        [
          { from: "s", to: "m", input: "" },
          { from: "m", to: "acc", input: "a" },
        ],
        "s",
        ["acc"]
      ),
    accepts: false,
    end: ["s", "m"],
  },
  {
    name: "an NFA with ε-transitions and no accept states",
    fsa: () => createFSA(["s", "m"], ["a"], [{ from: "s", to: "m", input: "" }], "s", []),
    accepts: false,
    end: ["s", "m"],
  },
];

const EMPTY_WORDS = [
  ['""', ""],
  ["[]", []],
];

describe("simulateFSA on the empty word", function () {
  for (const { name, fsa, accepts, end } of CASES) {
    for (const [label, word] of EMPTY_WORDS) {
      it(`${accepts ? "accepts" : "rejects"} ${label} on ${name}`, function () {
        assert.strictEqual(simulateFSA(word, fsa()), accepts);
      });

      it(`ends in ${JSON.stringify(end)} for ${label} on ${name}`, function () {
        const result = simulateFSA(word, fsa(), false, true);
        if (Array.isArray(end)) assert.sameMembers(result, end);
        else assert.strictEqual(result, end);
      });
    }
  }

  it("leaves the caller's empty array empty", function () {
    const word = [];
    for (const { fsa } of CASES) simulateFSA(word, fsa());
    assert.deepEqual(word, []);
  });

  it("still reads a symbol after the ε-transitions out of the start state", function () {
    const nfa = CASES.find(({ name }) => name === "an NFA with ε out of the start state that still needs a symbol").fsa();
    assert.isTrue(simulateFSA(["a"], nfa));
    assert.isTrue(simulateFSA("a", nfa));
  });
});

describe("simulateFSA with no word at all", function () {
  const machines = [
    ["a DFA", CASES[0]],
    ["an NFA", CASES[3]],
  ];

  for (const [kind, { fsa }] of machines) {
    for (const [label, missing] of [
      ["undefined", undefined],
      ["null", null],
    ]) {
      it(`throws a TypeError for ${label} on ${kind}: it is not the empty word`, function () {
        assert.throws(() => simulateFSA(missing, fsa()), TypeError);
      });
    }
  }
});
