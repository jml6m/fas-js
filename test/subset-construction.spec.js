import { subsetConstruction } from "../src/languages/NFAtoDFA";
import { RegularLanguage } from "../src/languages/RegularLanguage";
import { createFSA } from "../src/modules";

import { assert } from "chai";

function singleton(symbol) {
  return RegularLanguage.fromAutomaton(
    createFSA(
      ["q0", "q1", "dead"],
      symbol,
      [
        { from: "q0", to: "q1", input: symbol },
        { from: "q1", to: "dead", input: symbol },
        { from: "dead", to: "dead", input: symbol },
      ],
      "q0",
      ["q1"]
    )
  );
}

function wordsUpTo(symbols, length) {
  const words = [""];
  let layer = [""];
  for (let size = 0; size < length; size++) {
    const next = [];
    for (const word of layer) {
      for (const symbol of symbols) next.push(word + symbol);
    }
    words.push(...next);
    layer = next;
  }
  return words;
}

function agreesOnEveryWord(lang, symbols, length) {
  const converted = lang.toDFA();
  for (const word of wordsUpTo(symbols, length)) {
    assert.strictEqual(converted.contains(word), lang.contains(word), JSON.stringify(word));
  }
}

describe("subset construction on ε-transitions that reach another state", function () {
  it("follows a chain of ε-transitions", function () {
    const lang = RegularLanguage.fromAutomaton(
      createFSA(
        ["s", "m", "acc"],
        ["0"],
        [
          { from: "s", to: "m", input: "" },
          { from: "m", to: "acc", input: "" },
          { from: "s", to: "s", input: "0" },
          { from: "acc", to: "acc", input: "0" },
        ],
        "s",
        ["acc"]
      )
    );
    agreesOnEveryWord(lang, ["0"], 7);
    assert.isAbove(subsetConstruction(lang.getAutomaton()).subsetOf.get("d0").length, 1);
  });

  it("names each state, and the sorted states of the NFA it stands for", function () {
    const nfa = createFSA(
      ["s", "m", "acc"],
      ["1", "0"],
      [
        { from: "s", to: "s,acc", input: "0" },
        { from: "acc", to: "m", input: "" },
        { from: "m", to: "acc", input: "1" },
      ],
      "s",
      ["acc"]
    );
    const { definition, subsetOf } = subsetConstruction(nfa);
    assert.deepEqual(
      [...subsetOf],
      [
        ["d0", ["s"]],
        ["d1", ["acc", "m", "s"]],
        ["dead", []],
        ["d2", ["acc", "m"]],
      ]
    );
    assert.deepEqual(definition, {
      states: ["d0", "d1", "dead", "d2"],
      alphabet: ["0", "1"],
      transitions: [
        { from: "d0", to: "d1", input: "0" },
        { from: "dead", to: "dead", input: "0" },
        { from: "dead", to: "dead", input: "1" },
        { from: "d0", to: "dead", input: "1" },
        { from: "d1", to: "d1", input: "0" },
        { from: "d1", to: "d2", input: "1" },
        { from: "d2", to: "dead", input: "0" },
        { from: "d2", to: "d2", input: "1" },
      ],
      start: "d0",
      accepts: ["d1", "d2"],
    });
  });

  it("agrees after union", function () {
    agreesOnEveryWord(singleton("a").union(singleton("b")), ["a", "b"], 7);
  });

  it("agrees after concatenation", function () {
    agreesOnEveryWord(singleton("a").concat(singleton("b")), ["a", "b"], 7);
  });

  it("agrees after Kleene star", function () {
    agreesOnEveryWord(singleton("a").kleeneStar(), ["a"], 7);
  });

  it("agrees after star and union", function () {
    const lang = singleton("a").kleeneStar().union(singleton("b"));
    agreesOnEveryWord(lang, ["a", "b"], 7);
  });
});
