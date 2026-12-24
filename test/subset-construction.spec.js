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
