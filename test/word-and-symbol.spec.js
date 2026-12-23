/**
 * simulateFSA takes a word, stepOnceFSA takes one symbol: every kind of `w`, for every kind of
 * alphabet. Each machine below names its states after what it has read, so the state it ends in
 * shows how `w` was split.
 */
import { assert, expect } from "chai";

import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";

const E009 = "E-009";

const transitions = rows => rows.map(([from, input, to]) => ({ from, input, to }));

// The symbols are single code points.
const LETTERS = createFSA(
  ["start", "a", "b", "b then a", "other"],
  ["a", "b"],
  transitions([
    ["start", "a", "a"],
    ["start", "b", "b"],
    ["a", "a", "other"],
    ["a", "b", "other"],
    ["b", "a", "b then a"],
    ["b", "b", "other"],
    ["b then a", "a", "other"],
    ["b then a", "b", "other"],
    ["other", "a", "other"],
    ["other", "b", "other"],
  ]),
  "start",
  []
);

// Every symbol is longer than one code point.
const NAMES = createFSA(
  ["start", "ab", "ab then ba", "other"],
  ["ab", "ba"],
  transitions([
    ["start", "ab", "ab"],
    ["start", "ba", "other"],
    ["ab", "ab", "other"],
    ["ab", "ba", "ab then ba"],
    ["ab then ba", "ab", "other"],
    ["ab then ba", "ba", "other"],
    ["other", "ab", "other"],
    ["other", "ba", "other"],
  ]),
  "start",
  []
);

// "ab" is a symbol, and so is each of its letters.
const MIXED = createFSA(
  ["start", "a", "ab", "a then b", "ab then a", "other"],
  ["a", "b", "ab"],
  transitions([
    ["start", "a", "a"],
    ["start", "b", "other"],
    ["start", "ab", "ab"],
    ["a", "a", "other"],
    ["a", "b", "a then b"],
    ["a", "ab", "other"],
    ["ab", "a", "ab then a"],
    ["ab", "b", "other"],
    ["ab", "ab", "other"],
    ["a then b", "a", "other"],
    ["a then b", "b", "other"],
    ["a then b", "ab", "other"],
    ["ab then a", "a", "other"],
    ["ab then a", "b", "other"],
    ["ab then a", "ab", "other"],
    ["other", "a", "other"],
    ["other", "b", "other"],
    ["other", "ab", "other"],
  ]),
  "start",
  []
);

// The start state reaches "closure" without reading a symbol.
const NFA = createFSA(
  ["start", "closure", "a", "a then b"],
  ["a", "b"],
  transitions([
    ["start", "", "closure"],
    ["start", "a", "a"],
    ["a", "b", "a then b"],
  ]),
  "start",
  []
);

// An NFA whose start state has no ε-transition.
const NFA_WITHOUT_START_EPSILON = createFSA(
  ["start", "a", "after a"],
  ["a"],
  transitions([
    ["start", "a", "a"],
    ["a", "", "after a"],
  ]),
  "start",
  []
);

const endState = (w, fsa) => simulateFSA(w, fsa, false, true);
const show = w => (typeof w === "string" ? `"${w}"` : `[${w.map(symbol => JSON.stringify(symbol)).join(", ")}]`);

describe("a string", function () {
  // [w, alphabet, machine, the state simulateFSA ends in, the state stepOnceFSA returns]
  const CASES = [
    ["", "single letters", LETTERS, "start", E009],
    ["a", "single letters", LETTERS, "a", "a"],
    ["c", "single letters", LETTERS, E009, E009],
    ["ba", "single letters", LETTERS, "b then a", E009],
    ["ac", "single letters", LETTERS, E009, E009],
    ["", "long names", NAMES, "start", E009],
    ["ab", "long names", NAMES, E009, "ab"],
    ["abba", "long names", NAMES, E009, E009],
    ["ab", "a long name and its letters", MIXED, "a then b", "ab"],
  ];

  for (const [w, alphabet, fsa, simulated, stepped] of CASES) {
    describe(`${show(w)} with ${alphabet}`, function () {
      it(`simulateFSA: ${simulated === E009 ? "throws E-009" : `ends in "${simulated}"`}`, function () {
        if (simulated === E009) expect(() => endState(w, fsa)).to.throw(E009);
        else assert.equal(endState(w, fsa), simulated);
      });

      it(`stepOnceFSA: ${stepped === E009 ? "throws E-009" : `returns "${stepped}"`}`, function () {
        if (stepped === E009) expect(() => stepOnceFSA(w, "start", fsa)).to.throw(E009);
        else assert.equal(stepOnceFSA(w, "start", fsa), stepped);
      });
    });
  }

  it("is the ε-closure for both functions when it is empty and the machine is an NFA", function () {
    assert.sameMembers(endState("", NFA), ["start", "closure"]);
    assert.sameMembers(stepOnceFSA("", "start", NFA), ["start", "closure"]);
  });

  it("is compared exactly: a composed and a decomposed letter are different symbols", function () {
    const composed = createFSA(["q"], ["\u00e9"], transitions([["q", "\u00e9", "q"]]), "q", []);
    const decomposed = createFSA(["q"], ["e\u0301"], transitions([["q", "e\u0301", "q"]]), "q", []);
    expect(() => stepOnceFSA("e\u0301", "q", composed)).to.throw(E009);
    expect(() => stepOnceFSA("\u00e9", "q", decomposed)).to.throw(E009);
    expect(() => simulateFSA(["e\u0301"], composed)).to.throw(E009);
    expect(() => simulateFSA(["\u00e9"], decomposed)).to.throw(E009);
  });

  it("does not read the letter ε as the empty symbol", function () {
    expect(() => simulateFSA("ε", NFA)).to.throw(E009);
    expect(() => stepOnceFSA("ε", "start", NFA)).to.throw(E009);
  });
});

describe("an array as the word of simulateFSA", function () {
  // [w, alphabet, machine, the state simulateFSA ends in]
  const CASES = [
    [[], "single letters", LETTERS, "start"],
    [["b", "a"], "single letters", LETTERS, "b then a"],
    [["ba"], "single letters", LETTERS, E009],
    [["a", "c"], "single letters", LETTERS, E009],
    [[""], "single letters", LETTERS, E009],
    [["a", "", "b"], "single letters", LETTERS, E009],
    [[], "long names", NAMES, "start"],
    [["ab"], "long names", NAMES, "ab"],
    [["ab", "ba"], "long names", NAMES, "ab then ba"],
    [["ab"], "a long name and its letters", MIXED, "ab"],
    [["a", "b"], "a long name and its letters", MIXED, "a then b"],
    [["ab", "a"], "a long name and its letters", MIXED, "ab then a"],
  ];

  for (const [w, alphabet, fsa, simulated] of CASES) {
    it(`${show(w)} with ${alphabet}: ${simulated === E009 ? "throws E-009" : `ends in "${simulated}"`}`, function () {
      if (simulated === E009) expect(() => endState(w, fsa)).to.throw(E009);
      else assert.equal(endState(w, fsa), simulated);
    });
  }

  it("reads nothing for an empty string in it, on an NFA", function () {
    assert.sameMembers(endState([""], NFA), ["start", "closure"]);
    assert.sameMembers(endState(["a", "", "b"], NFA), ["a then b"]);
    assert.sameMembers(endState(["", "a", "b", ""], NFA), ["a then b"]);
  });

  it("throws TypeError for an element that is not a string, even after an unknown symbol", function () {
    const sparse = Object.assign([], { 1: "a" });
    for (const w of [["a", 0], ["c", 0], [["a"]], sparse]) {
      expect(() => simulateFSA(w, LETTERS)).to.throw(TypeError);
      expect(() => simulateFSA(w, NFA)).to.throw(TypeError);
    }
  });
});

describe("the empty word", function () {
  const accepting = (from, to) => createFSA(["start", "end"], ["a"], transitions([[from, "", to]]), "start", ["end"]);

  it("ends in the same states as a string and as an array, on an NFA", function () {
    for (const w of ["", []]) {
      assert.sameMembers(endState(w, NFA), ["start", "closure"]);
      assert.sameMembers(endState(w, NFA_WITHOUT_START_EPSILON), ["start"]);
    }
  });

  it("is accepted as a string and as an array when the ε-closure holds an accept state", function () {
    for (const w of ["", []]) {
      assert.isTrue(simulateFSA(w, accepting("start", "end")));
      assert.sameMembers(endState(w, accepting("start", "end")), ["end"]);
      assert.isFalse(simulateFSA(w, accepting("end", "start")));
      assert.sameMembers(endState(w, accepting("end", "start")), ["start"]);
    }
  });
});

describe("an array as the symbol of stepOnceFSA", function () {
  for (const w of [[], ["a"], ["ab"], ["a", "b"], [""]]) {
    it(`throws TypeError for ${show(w)}, whatever the alphabet`, function () {
      for (const fsa of [LETTERS, NAMES, MIXED, NFA]) {
        expect(() => stepOnceFSA(w, "start", fsa)).to.throw(TypeError);
      }
    });
  }
});

describe("a word and its symbols one step at a time", function () {
  it("end in the same state on a DFA with long names", function () {
    const first = stepOnceFSA("ab", "start", MIXED);
    assert.equal(first, "ab");
    const second = stepOnceFSA("a", first, MIXED);
    assert.equal(second, "ab then a");
    assert.equal(endState(["ab", "a"], MIXED), second);
  });

  it("end in the same states on an NFA, starting from the ε-closure", function () {
    const closure = stepOnceFSA("", "start", NFA);
    const first = stepOnceFSA("a", closure, NFA);
    assert.sameMembers(first, ["a"]);
    const second = stepOnceFSA("b", first, NFA);
    assert.sameMembers(second, ["a then b"]);
    assert.sameMembers(endState(["a", "b"], NFA), second);
  });
});
