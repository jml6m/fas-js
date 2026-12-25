/**
 * Each character class as one string and as one array element.
 * A string is split into code points. One array element is one symbol, in an alphabet and in a
 * word. stepOnceFSA takes one string and does not split it.
 */
import { assert, expect } from "chai";

import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";

// One code point in either container is the same symbol.
const ONE_CODE_POINT = ["a", "0", "λ", "é", "🙂", "\uD800"];

// Several code points are several symbols as a string, and one symbol as an array element.
const SEVERAL_CODE_POINTS = ["up", "e\u0301", "🇺🇸", "👍🏽"];

// Man, woman, girl, and boy, joined by U+200D. The joiner occurs more than once.
const FAMILY = "👨‍👩‍👧‍👦";

function onString(symbol) {
  const points = [...symbol];
  return createFSA(
    ["q"],
    symbol,
    points.map((input) => ({ from: "q", to: "q", input })),
    "q",
    ["q"]
  );
}

function onElement(symbol) {
  return createFSA(["q"], [symbol], [{ from: "q", to: "q", input: symbol }], "q", ["q"]);
}

describe("a character class in both containers", function () {
  describe("one code point", function () {
    for (const symbol of ONE_CODE_POINT) {
      it(`agrees for ${JSON.stringify(symbol)}`, function () {
        for (const fsa of [onString(symbol), onElement(symbol)]) {
          assert.deepEqual(fsa.getAlphabet().sigma, [symbol]);
          assert.isTrue(simulateFSA(symbol, fsa));
          assert.isTrue(simulateFSA([symbol], fsa));
          assert.equal(stepOnceFSA(symbol, "q", fsa), "q");
        }
      });
    }
  });

  describe("several code points", function () {
    for (const symbol of SEVERAL_CODE_POINTS) {
      it(`splits ${JSON.stringify(symbol)} only as a string`, function () {
        const asString = onString(symbol);
        assert.deepEqual(asString.getAlphabet().sigma, [...symbol]);
        assert.isTrue(simulateFSA(symbol, asString));
        assert.isTrue(simulateFSA([...symbol], asString));
        expect(() => simulateFSA([symbol], asString)).to.throw("E-009");
        expect(() => stepOnceFSA(symbol, "q", asString)).to.throw("E-009");

        const asElement = onElement(symbol);
        assert.deepEqual(asElement.getAlphabet().sigma, [symbol]);
        assert.isTrue(simulateFSA([symbol], asElement));
        assert.equal(stepOnceFSA(symbol, "q", asElement), "q");
        expect(() => simulateFSA(symbol, asElement)).to.throw("E-009");
      });
    }
  });

  describe("the empty string", function () {
    it("is no symbols when it is the whole alphabet, as a string or as the only array element", function () {
      expect(() => createFSA(["q"], "", [], "q", ["q"])).to.throw("E-014");
      expect(() => onElement("")).to.throw("E-014");
    });

    it("is the empty symbol on an NFA when it is an array element next to a symbol", function () {
      const fsa = createFSA(["q"], ["a", ""], [{ from: "q", to: "q", input: "" }], "q", ["q"]);
      assert.deepEqual(fsa.getAlphabet().sigma, ["a", ""]);
      assert.deepEqual(stepOnceFSA("", "q", fsa), ["q"]);
      assert.isTrue(simulateFSA("", fsa));
    });

    // A transition on the empty string is what makes createFSA build an NFA, so the
    // missing-transition failure is how a DFA alphabet rejects that symbol.
    it("cannot be a symbol of a DFA alphabet", function () {
      const writeError = console.error;
      console.error = () => {};
      try {
        expect(() => createFSA(["q"], ["a", ""], [{ from: "q", to: "q", input: "a" }], "q", ["q"])).to.throw("E-008");
      } finally {
        console.error = writeError;
      }
    });
  });

  describe("a sequence joined by U+200D", function () {
    it("is one symbol as an array element", function () {
      const fsa = onElement(FAMILY);
      assert.deepEqual(fsa.getAlphabet().sigma, [FAMILY]);
      assert.isTrue(simulateFSA([FAMILY], fsa));
      assert.equal(stepOnceFSA(FAMILY, "q", fsa), "q");
      expect(() => simulateFSA(FAMILY, fsa)).to.throw("E-009");
    });

    it("is read as its code points, and a repeated joiner is still a duplicate symbol", function () {
      expect(() => onString(FAMILY)).to.throw("E-001");
      const points = [...new Set([...FAMILY])];
      const fsa = createFSA(
        ["q"],
        points,
        points.map((input) => ({ from: "q", to: "q", input })),
        "q",
        ["q"]
      );
      assert.isTrue(simulateFSA(FAMILY, fsa));
      expect(() => simulateFSA([FAMILY], fsa)).to.throw("E-009");
      expect(() => stepOnceFSA(FAMILY, "q", fsa)).to.throw("E-009");
    });
  });
});
