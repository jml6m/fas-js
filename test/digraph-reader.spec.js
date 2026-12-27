/**
 * The reader behind the digraph tests, on Graphviz JSON written here by hand. Nothing in this
 * file loads Graphviz or the library.
 */
import { assert } from "chai";

import { readGraph, readLabel } from "./helpers/readDot.js";

const marker = { _gvid: 0, name: "qi", shape: "point" };
const a = { _gvid: 1, name: "a", shape: "circle" };
const b = { _gvid: 2, name: "b", shape: "circle" };

describe("reader of the digraph tests (#519)", function () {
  describe("readGraph()", function () {
    it("reads states, the start state, accept states and transitions", function () {
      const machine = readGraph({
        objects: [marker, a, { ...b, shape: "doublecircle" }],
        edges: [
          { tail: 0, head: 1 },
          { tail: 1, head: 2, label: "x" },
          { tail: 2, head: 1, label: "y" },
        ],
      });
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
      assert.equal(readGraph({ objects: [marker, a, b], edges: [{ tail: 0, head: 2 }] }).start, "b");
    });

    it("finds the marker by its shape, whatever its name and position", function () {
      const machine = readGraph({
        objects: [
          { _gvid: 0, name: "qi", shape: "circle" },
          { _gvid: 1, name: "qi_", shape: "point" },
        ],
        edges: [{ tail: 1, head: 0 }],
      });
      assert.deepEqual(machine, { states: ["qi"], start: "qi", accepts: [], transitions: [] });
    });

    it("reads quotes and backslashes in the names of states, everywhere a name is used", function () {
      const machine = readGraph({
        objects: [marker, { _gvid: 1, name: 'a"b', shape: "doublecircle" }, { _gvid: 2, name: String.raw`c\\d\\`, shape: "doublecircle" }],
        edges: [
          { tail: 0, head: 2 },
          { tail: 1, head: 2, label: "x" },
          { tail: 2, head: 1, label: "x" },
        ],
      });
      assert.deepEqual(machine, {
        states: ['a"b', "c\\d\\"],
        start: "c\\d\\",
        accepts: ['a"b', "c\\d\\"],
        transitions: [
          { from: 'a"b', to: "c\\d\\", input: "x" },
          { from: "c\\d\\", to: 'a"b', input: "x" },
        ],
      });
    });

    it("reads one transition for each symbol of a label", function () {
      const machine = readGraph({
        objects: [marker, a, b],
        edges: [
          { tail: 0, head: 1 },
          { tail: 1, head: 2, label: "x,y" },
        ],
      });
      assert.deepEqual(machine.transitions, [
        { from: "a", to: "b", input: "x" },
        { from: "a", to: "b", input: "y" },
      ]);
    });

    it("keeps several edges between the same two states, also when they repeat a symbol", function () {
      const machine = readGraph({
        objects: [marker, a, b],
        edges: [
          { tail: 0, head: 1 },
          { tail: 1, head: 2, label: "x" },
          { tail: 1, head: 2, label: "y" },
          { tail: 1, head: 2, label: "x" },
        ],
      });
      assert.deepEqual(machine.transitions, [
        { from: "a", to: "b", input: "x" },
        { from: "a", to: "b", input: "y" },
        { from: "a", to: "b", input: "x" },
      ]);
    });

    it("refuses a graph without a start marker", function () {
      assert.throws(() => readGraph({ objects: [{ _gvid: 0, name: "a", shape: "circle" }], edges: [] }), "expected one start marker, found 0");
      assert.throws(() => readGraph({}), "expected one start marker, found 0");
    });

    it("refuses a graph with two start markers", function () {
      const objects = [marker, a, { _gvid: 2, name: "qj", shape: "point" }];
      assert.throws(() => readGraph({ objects, edges: [{ tail: 0, head: 1 }] }), "expected one start marker, found 2");
    });

    it("refuses a start marker without an edge", function () {
      const edges = [{ tail: 1, head: 2, label: "x" }];
      assert.throws(() => readGraph({ objects: [marker, a, b], edges }), "expected one edge from the start marker, found 0");
      assert.throws(() => readGraph({ objects: [marker, a, b] }), "expected one edge from the start marker, found 0");
    });

    it("refuses a start marker with two edges", function () {
      const edges = [
        { tail: 0, head: 1 },
        { tail: 0, head: 2 },
      ];
      assert.throws(() => readGraph({ objects: [marker, a, b], edges }), "expected one edge from the start marker, found 2");
    });
  });

  // Graphviz gives each backslash of a label twice
  describe("readLabel()", function () {
    for (const [rule, label, symbols] of [
      ["one symbol", "x", ["x"]],
      ["a symbol of several characters", "up", ["up"]],
      ["several symbols, in the order of the label", "b,a,c", ["b", "a", "c"]],
      ["a comma inside a symbol", String.raw`a\\,b,c`, ["a,b", "c"]],
      ["a symbol that is a comma", String.raw`\\,`, [","]],
      ["a backslash inside a symbol", String.raw`a\\\\b,c`, ["a\\b", "c"]],
      ["a symbol that is a backslash, before another symbol", String.raw`\\\\,c`, ["\\", "c"]],
      ["a quote", '",x', ['"', "x"]],
      ["ε for the empty string", "ε,x", ["", "x"]],
      ['a symbol that is itself "ε"', String.raw`\\ε,x`, ["ε", "x"]],
      ["both kinds of ε in one label", String.raw`\\ε,ε`, ["ε", ""]],
      ["ε inside a longer symbol", "aε", ["aε"]],
      ["an empty label, which generateDigraph() never writes", "", [""]],
    ]) {
      it(`reads ${rule}`, function () {
        assert.deepEqual(readLabel(label), symbols);
      });
    }

    it("refuses a label that ends in a backslash with nothing after it", function () {
      assert.throws(() => readLabel(String.raw`a\\`), "a label ends in a backslash");
    });
  });
});
