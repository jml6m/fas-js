/**
 * The reader behind the digraph tests. What it reads is tested on Graphviz JSON written here by hand.
 *
 * What it refuses is in fixtures/digraph-refused/. The files there are the only list of the cases. Each
 * drawing is drawings/plain-names.dot from fixtures/digraph/ with one mistake. A case is two files with
 * the same name:
 *
 *   drawings/<name>.dot   the text with the mistake
 *   reasons/<name>.json   `about` says what is wrong, and `error` is how the message starts
 *
 * Nothing in this file loads the library.
 */
import { Graphviz } from "@hpcc-js/wasm-graphviz";
import { assert } from "chai";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { fixtureNames } from "./helpers/fixtureNames.js";
import { readDot, readGraph, readLabel, shownText } from "./helpers/readDot.js";
import { requireFields } from "./helpers/requireFields.js";

const REFUSED = resolve(import.meta.dirname, "fixtures/digraph-refused");

const marker = { _gvid: 0, name: "qi", label: "\\N", shape: "point" };
const a = { _gvid: 1, name: "a", label: "\\N", shape: "circle" };
const b = { _gvid: 2, name: "b", label: "\\N", shape: "circle" };
const graph = (objects, edges) => ({ name: "fsa", directed: true, strict: false, rankdir: "LR", _subgraph_cnt: 0, objects, edges });

describe("reader of the digraph tests (#519)", function () {
  describe("readGraph()", function () {
    it("reads states, the start state, accept states and transitions", function () {
      const machine = readGraph(
        graph(
          [marker, a, { ...b, shape: "doublecircle" }],
          [
            { tail: 0, head: 1 },
            { tail: 1, head: 2, label: "x" },
            { tail: 2, head: 1, label: "y" },
          ]
        )
      );
      assert.deepEqual(machine, {
        states: ["a", "b"],
        start: "a",
        accepts: ["b"],
        transitions: [
          { from: "a", to: "b", input: "x" },
          { from: "b", to: "a", input: "y" },
        ],
      });
    });

    it("takes the start state from the marker's edge, not from the order of the nodes", function () {
      assert.equal(readGraph(graph([marker, a, b], [{ tail: 0, head: 2 }])).start, "b");
    });

    it("finds the marker by its shape, whatever its name and position", function () {
      const machine = readGraph(
        graph(
          [
            { ...a, _gvid: 0, name: "qi" },
            { ...marker, _gvid: 1, name: "qi_" },
          ],
          [{ tail: 1, head: 0 }]
        )
      );
      assert.deepEqual(machine, { states: ["qi"], start: "qi", accepts: [], transitions: [] });
    });

    it("reads a state by the text it shows, everywhere a name is used", function () {
      const machine = readGraph(
        graph(
          [marker, { ...a, name: 'a"b', shape: "doublecircle" }, { ...b, name: "%7", label: String.raw`%c\\d\\&amp;lt;`, shape: "doublecircle" }],
          [
            { tail: 0, head: 2 },
            { tail: 1, head: 2, label: "x" },
            { tail: 2, head: 1, label: "x" },
          ]
        )
      );
      assert.deepEqual(machine, {
        states: ['a"b', "%c\\d\\&lt;"],
        start: "%c\\d\\&lt;",
        accepts: ['a"b', "%c\\d\\&lt;"],
        transitions: [
          { from: 'a"b', to: "%c\\d\\&lt;", input: "x" },
          { from: "%c\\d\\&lt;", to: 'a"b', input: "x" },
        ],
      });
    });

    it("reads one transition for each symbol of a label", function () {
      const machine = readGraph(
        graph(
          [marker, a, b],
          [
            { tail: 0, head: 1 },
            { tail: 1, head: 2, label: "x,y" },
          ]
        )
      );
      assert.deepEqual(machine.transitions, [
        { from: "a", to: "b", input: "x" },
        { from: "a", to: "b", input: "y" },
      ]);
    });
  });

  describe("readDot()", function () {
    let graphviz;

    before(async function () {
      this.timeout(20000);
      graphviz = await Graphviz.load();
    });

    for (const name of fixtureNames(REFUSED, { drawings: ".dot", reasons: ".json" })) {
      const file = `reasons/${name}.json`;
      const { about, error } = requireFields(JSON.parse(readFileSync(join(REFUSED, file), "utf8")), file, ["about", "error"]);

      it(`refuses ${name}: ${about}`, function () {
        const dot = readFileSync(join(REFUSED, "drawings", `${name}.dot`), "utf8");
        let message = "";
        try {
          readDot(graphviz, dot);
        } catch (thrown) {
          message = thrown.message;
        }
        assert.equal(message.trim().split("\n")[0], error);
      });
    }
  });

  describe("shownText()", function () {
    for (const [rule, text, shown] of [
      ["a backslash, which Graphviz gives twice", String.raw`a\\b\\\\c`, String.raw`a\b\\c`],
      ["&amp; as &", "&amp;,&amp;lt;", "&,&lt;"],
      ["a plain &", "R&D & more;", "R&D & more;"],
    ]) {
      it(`reads ${rule}`, function () {
        assert.equal(shownText(text), shown);
      });
    }

    it("refuses a character reference that Graphviz shows as another character", function () {
      for (const text of ["&lt;", "a&#60;", "&#x3C;b", "&#;"]) assert.throws(() => shownText(text), `Graphviz shows another character for a part of ${text}`);
    });
  });

  describe("readLabel()", function () {
    for (const [rule, label, symbols] of [
      ["one symbol", "x", ["x"]],
      ["a symbol of several characters", "up", ["up"]],
      ["several symbols", "a,b,up", ["a", "b", "up"]],
      ["a comma inside a symbol", String.raw`a\,b,c`, ["a,b", "c"]],
      ["a symbol that is a comma", String.raw`\,`, [","]],
      ["a backslash inside a symbol", String.raw`a\\b,c`, ["a\\b", "c"]],
      ["a symbol that is a backslash, before another symbol", String.raw`\\,c`, ["\\", "c"]],
      ["a quote", '",x', ['"', "x"]],
      ["ε for the empty string", "x,ε", ["x", ""]],
      ['a symbol that is itself "ε"', String.raw`\ε,x`, ["ε", "x"]],
      ["both kinds of ε in one label", String.raw`\ε,ε`, ["ε", ""]],
      ["ε inside a longer symbol", "aε", ["aε"]],
    ]) {
      it(`reads ${rule}`, function () {
        assert.deepEqual(readLabel(label), symbols);
      });
    }

    it("refuses a label with nothing where a symbol should be", function () {
      for (const label of ["", ",a", "a,", "a,,b"]) assert.throws(() => readLabel(label), "a label has nothing where a symbol should be");
    });

    it("refuses symbols that are not sorted by how they are written, or repeated", function () {
      for (const label of ["b,a", "a,c,b", "a,a", "10,1", "ε,x"])
        assert.throws(() => readLabel(label), "the symbols of a label are not sorted, or one is there twice");
    });
  });
});
