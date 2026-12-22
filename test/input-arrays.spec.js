/**
 * toArray() and toSymbols(): how one value or a list becomes the array the rest of the library
 * reads, and how simulateFSA() and createFSA() use them.
 */
import { assert, expect } from "chai";

import { toArray, toSymbols } from "../src/globals/globals";
import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";

const STRESS = 1_000_000;

describe("toArray()", function () {
  describe("a single value", function () {
    it("becomes a one-item array", function () {
      assert.deepEqual(toArray("q1"), ["q1"]);
      assert.deepEqual(toArray(5), [5]);
      assert.deepEqual(toArray(true), [true]);
    });

    it("keeps an object itself, not a copy", function () {
      const transition = { from: "a", to: "b", input: "0" };
      const result = toArray(transition);
      assert.lengthOf(result, 1);
      assert.strictEqual(result[0], transition);
    });

    it("keeps the empty string as one item", function () {
      assert.deepEqual(toArray(""), [""]);
    });

    it("wraps undefined and null instead of dropping them", function () {
      assert.deepEqual(toArray(undefined), [undefined]);
      assert.deepEqual(toArray(null), [null]);
    });

    it("wraps a Set, a Map, a string object and an array-like object, which are not arrays", function () {
      const set = new Set(["a"]);
      const map = new Map([["a", 1]]);
      const boxed = new String("ab");
      const arrayLike = { 0: "a", length: 1 };
      assert.strictEqual(toArray(set)[0], set);
      assert.strictEqual(toArray(map)[0], map);
      assert.strictEqual(toArray(boxed)[0], boxed);
      assert.strictEqual(toArray(arrayLike)[0], arrayLike);
      for (const value of [set, map, boxed, arrayLike]) assert.lengthOf(toArray(value), 1);
    });
  });

  describe("a list", function () {
    it("gives the same items in the same order", function () {
      assert.deepEqual(toArray(["q1", "q2", "q3"]), ["q1", "q2", "q3"]);
    });

    it("is copied: the result is a new array", function () {
      const list = ["q1", "q2"];
      assert.notStrictEqual(toArray(list), list);
    });

    it("is never changed through the result", function () {
      const list = ["q1", "q2"];
      const result = toArray(list);
      result.push("q3");
      result[0] = "changed";
      assert.deepEqual(list, ["q1", "q2"]);
    });

    it("reads a frozen array without changing it", function () {
      const list = Object.freeze(["a", "b"]);
      const result = toArray(list);
      assert.deepEqual(result, ["a", "b"]);
      assert.isFalse(Object.isFrozen(result));
    });

    it("gives a new empty array for an empty list", function () {
      const list = [];
      const result = toArray(list);
      assert.deepEqual(result, []);
      assert.notStrictEqual(result, list);
    });

    it("keeps duplicates, empty strings, undefined and null items", function () {
      assert.deepEqual(toArray(["a", "a", "", undefined, null]), ["a", "a", "", undefined, null]);
    });

    it("reads holes in a sparse array as undefined", function () {
      const result = toArray([, "a"]); // eslint-disable-line no-sparse-arrays
      assert.lengthOf(result, 2);
      assert.isUndefined(result[0]);
      assert.isTrue(0 in result);
    });

    it("treats an array of arrays as a list of arrays, one level deep", function () {
      const inner = ["a"];
      const result = toArray([inner]);
      assert.lengthOf(result, 1);
      assert.strictEqual(result[0], inner);
    });

    it(`copies a list of ${STRESS.toLocaleString("en-US")} items`, function () {
      const list = Array.from({ length: STRESS }, (_, i) => `q${i}`);
      const result = toArray(list);
      assert.lengthOf(result, STRESS);
      assert.equal(result[STRESS - 1], `q${STRESS - 1}`);
    });
  });
});

describe("toSymbols()", function () {
  describe("a string", function () {
    it("is split into its symbols", function () {
      assert.deepEqual(toSymbols("0110"), ["0", "1", "1", "0"]);
    });

    it("gives no symbols when empty", function () {
      assert.deepEqual(toSymbols(""), []);
    });

    it("is split by code point, so an emoji made of one code point is one symbol", function () {
      assert.deepEqual(toSymbols("a🙂b"), ["a", "🙂", "b"]);
      assert.deepEqual(toSymbols("状態"), ["状", "態"]);
    });

    it("splits a character built from several code points into several symbols", function () {
      assert.deepEqual(toSymbols("é"), ["e", "́"]); // e + combining acute accent
      assert.deepEqual(toSymbols("🇺🇸"), ["🇺", "🇸"]); // a flag is two regional indicators
      assert.lengthOf(toSymbols("👨‍👩‍👧"), 5); // three people joined by two zero-width joiners
    });

    it("keeps a lone surrogate as one symbol", function () {
      assert.deepEqual(toSymbols("a\uD800b"), ["a", "\uD800", "b"]);
    });

    it(`splits a string of ${STRESS.toLocaleString("en-US")} symbols`, function () {
      const symbols = toSymbols("01".repeat(STRESS / 2));
      assert.lengthOf(symbols, STRESS);
      assert.equal(symbols[STRESS - 1], "1");
    });
  });

  describe("an array", function () {
    it("keeps each item as one symbol, however long", function () {
      assert.deepEqual(toSymbols(["up", "down", "🇺🇸", ""]), ["up", "down", "🇺🇸", ""]);
    });

    it("is copied and never changed", function () {
      const word = ["0", "1"];
      const symbols = toSymbols(word);
      assert.notStrictEqual(symbols, word);
      symbols.push("1");
      assert.deepEqual(word, ["0", "1"]);
    });

    it("gives a new empty array when empty", function () {
      const word = [];
      const symbols = toSymbols(word);
      assert.deepEqual(symbols, []);
      assert.notStrictEqual(symbols, word);
    });

    it("reads a frozen array", function () {
      assert.deepEqual(toSymbols(Object.freeze(["0", "1"])), ["0", "1"]);
    });
  });
});

describe("simulateFSA() reads its input once, through toSymbols()", function () {
  const dfa = () =>
    createFSA(
      ["even", "odd"],
      ["0", "1"],
      [
        { from: "even", to: "odd", input: "1" },
        { from: "even", to: "even", input: "0" },
        { from: "odd", to: "even", input: "1" },
        { from: "odd", to: "odd", input: "0" },
      ],
      "even",
      ["even"]
    );
  const nfa = () =>
    createFSA(
      ["s", "a", "b"],
      ["0", "1"],
      [
        { from: "s", to: "a,b", input: "1" },
        { from: "a", to: "a", input: "0" },
        { from: "s", to: "b", input: "" },
      ],
      "s",
      ["b"]
    );

  for (const [kind, build] of [
    ["DFA", dfa],
    ["NFA", nfa],
  ]) {
    describe(`on a${kind === "NFA" ? "n" : ""} ${kind}`, function () {
      it("gives the same answers for a string and for the same symbols in an array", function () {
        for (const word of ["", "1", "10", "0110", "111"]) {
          assert.deepEqual(simulateFSA(word, build()), simulateFSA([...word], build()), `"${word}"`);
          assert.deepEqual(simulateFSA(word, build(), false, true), simulateFSA([...word], build(), false, true), `"${word}" end state`);
        }
      });

      it("leaves the caller's array unchanged", function () {
        const word = ["1", "0"];
        simulateFSA(word, build());
        simulateFSA(word, build(), false, true);
        assert.deepEqual(word, ["1", "0"]);
      });

      it("reads a frozen array", function () {
        assert.doesNotThrow(() => simulateFSA(Object.freeze(["1", "0"]), build()));
      });

      it("throws TypeError for input that is neither a string nor an array", function () {
        for (const word of [undefined, null, 5, true, {}, new Set(["1"]), new String("1"), () => "1"]) {
          expect(() => simulateFSA(word, build()), String(word)).to.throw(TypeError);
        }
      });

      it("rejects an array item that is not a symbol of the alphabet with E-009", function () {
        expect(() => simulateFSA(["1", "2"], build())).to.throw("E-009");
        expect(() => simulateFSA(["10"], build())).to.throw("E-009");
      });
    });
  }
});

describe("createFSA() reads its states and transitions through toArray()", function () {
  const transition = { from: "a", to: "a", input: "0" };

  it("accepts one state name as a string", function () {
    const fsa = createFSA("a", "0", [transition], "a", ["a"]);
    assert.deepEqual([...fsa.getStates()].map((state) => state.name), ["a"]);
  });

  it("accepts one transition as an object", function () {
    const fsa = createFSA(["a"], "0", transition, "a", ["a"]);
    assert.lengthOf([...fsa.getTFunc()], 1);
    assert.isTrue(simulateFSA("00", fsa));
  });

  it("gives the same machine for a single value and for a one-item array", function () {
    const single = createFSA("a", "0", transition, "a", ["a"]);
    const listed = createFSA(["a"], "0", [transition], "a", ["a"]);
    assert.equal(single.generateDigraph(), listed.generateDigraph());
  });

  it("leaves the caller's state and transition arrays unchanged", function () {
    const states = ["a", "b"];
    const transitions = [
      { from: "a", to: "b", input: "0" },
      { from: "b", to: "a", input: "0" },
    ];
    const copy = structuredClone(transitions);
    createFSA(states, "0", transitions, "a", ["b"]);
    assert.deepEqual(states, ["a", "b"]);
    assert.deepEqual(transitions, copy);
  });

  it("reads frozen state and transition arrays", function () {
    const states = Object.freeze(["a"]);
    const transitions = Object.freeze([Object.freeze({ ...transition })]);
    assert.doesNotThrow(() => createFSA(states, "0", transitions, "a", ["a"]));
  });

  it("still throws TypeError for states that are neither a string nor an array", function () {
    for (const states of [undefined, null, 5, {}, new Set(["a"])]) {
      expect(() => createFSA(states, "0", [transition], "a", ["a"]), String(states)).to.throw(TypeError);
    }
  });

  it("still throws TypeError for transitions that are not objects", function () {
    for (const transitions of [undefined, "a", 5, true]) {
      expect(() => createFSA(["a"], "0", transitions, "a", ["a"]), String(transitions)).to.throw(TypeError);
    }
  });
});

describe("a Unicode character is an alphabet symbol", function () {
  it("keeps one code point whole, as a string or as an array", function () {
    for (const symbol of ["λ", "🙂"]) {
      const fsa = createFSA(["q"], symbol, [{ from: "q", to: "q", input: symbol }], "q", ["q"]);
      assert.deepEqual(fsa.getAlphabet().sigma, [symbol]);
      assert.isTrue(simulateFSA(symbol, fsa));
      assert.isTrue(simulateFSA([symbol], fsa));
      assert.equal(stepOnceFSA(symbol, "q", fsa), "q");
    }
  });

  it("keeps several code points as one symbol only when they are one array element", function () {
    const symbol = "🇺🇸";
    const fsa = createFSA(["q"], [symbol], [{ from: "q", to: "q", input: symbol }], "q", ["q"]);
    assert.deepEqual(fsa.getAlphabet().sigma, [symbol]);
    assert.isTrue(simulateFSA([symbol], fsa));
    assert.equal(stepOnceFSA(symbol, "q", fsa), "q");
    expect(() => simulateFSA(symbol, fsa)).to.throw("E-009");
  });
});
