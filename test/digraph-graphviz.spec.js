/**
 * What the reader behind the digraph tests needs from Graphviz, on DOT written here by hand.
 * Nothing in this file calls the library: when an upgrade of @hpcc-js/wasm-graphviz changes the
 * output, these tests fail and name the difference.
 */
import { Graphviz } from "@hpcc-js/wasm-graphviz";
import { assert } from "chai";

import { parseDot } from "./helpers/readDot.js";

describe("Graphviz output the digraph tests rely on (#520)", function () {
  let graphviz;

  before(async function () {
    this.timeout(20000);
    graphviz = await Graphviz.load();
  });

  const names = (dot) => parseDot(graphviz, dot).objects.map((node) => node.name);
  const labels = (dot) => parseDot(graphviz, dot).edges.map((edge) => edge.label);

  describe("names", function () {
    for (const [kind, dot, expected] of [
      ["a bare name", "digraph { q0; _x; }", ["q0", "_x"]],
      ["a quoted name", 'digraph { "q 1"; "a:b"; }', ["q 1", "a:b"]],
      ["a quoted keyword", 'digraph { "node"; "EDGE"; }', ["node", "EDGE"]],
      ["a numeral, as it was written", "digraph { 1; -1.5; .5; 7.; }", ["1", "-1.5", ".5", "7."]],
      ["a non-ASCII name", "digraph { é; 状態; 🙂; }", ["é", "状態", "🙂"]],
      [String.raw`\" as a quote`, String.raw`digraph { "a\"b"; }`, ['a"b']],
      [String.raw`\\ as two backslashes`, String.raw`digraph { "a\\b"; "a\\"; }`, [String.raw`a\\b`, String.raw`a\\`]],
    ]) {
      it(`returns ${kind}`, function () {
        assert.deepEqual(names(dot), expected);
      });
    }
  });

  describe("labels", function () {
    for (const [kind, dot, expected] of [
      ["text with commas and ε", 'digraph { a -> b [ label = "x,ε" ]; }', ["x,ε"]],
      [String.raw`\" as a quote`, String.raw`digraph { a -> b [ label = "\"" ]; }`, ['"']],
      [String.raw`\\ as two backslashes`, String.raw`digraph { a -> b [ label = "\\,x" ]; }`, [String.raw`\\,x`]],
    ]) {
      it(`returns ${kind}`, function () {
        assert.deepEqual(labels(dot), expected);
      });
    }
  });

  describe("shapes", function () {
    for (const shape of ["point", "circle", "doublecircle"]) {
      it(`returns ${shape} when the node sets it`, function () {
        assert.equal(parseDot(graphviz, `digraph { a [shape = ${shape}]; }`).objects[0].shape, shape);
      });
    }

    it("returns the default that was set before the node, and leaves earlier nodes alone", function () {
      const { objects } = parseDot(graphviz, "digraph { a [shape = doublecircle]; node [shape = point]; qi; node [shape = circle]; b; }");
      assert.deepEqual(
        objects.map((node) => [node.name, node.shape]),
        [
          ["a", "doublecircle"],
          ["qi", "point"],
          ["b", "circle"],
        ]
      );
    });
  });

  describe("edges", function () {
    it("numbers each node with its place in the list", function () {
      const { objects } = parseDot(graphviz, "digraph { b; a; c -> a; }");
      assert.deepEqual(
        objects.map((node) => [node._gvid, node.name]),
        [
          [0, "b"],
          [1, "a"],
          [2, "c"],
        ]
      );
    });

    it("gives the two ends of an edge as the numbers of its nodes", function () {
      const { edges } = parseDot(graphviz, "digraph { b; a; a -> b; }");
      assert.deepEqual(
        edges.map((edge) => [edge.tail, edge.head]),
        [[1, 0]]
      );
    });

    it("keeps an edge from a node to itself", function () {
      const { edges } = parseDot(graphviz, "digraph { a -> a; }");
      assert.deepEqual(
        edges.map((edge) => [edge.tail, edge.head]),
        [[0, 0]]
      );
    });

    it("keeps two edges between the same two nodes", function () {
      assert.sameMembers(labels("digraph { a -> b [ label = x ]; a -> b [ label = y ]; }"), ["x", "y"]);
    });
  });

  // The kinds of text generateDigraph() returned in 1.11.0 for unusual names and symbols
  describe("text that is not what was meant", function () {
    for (const [kind, dot] of [
      ["a bare keyword as a node", "digraph { node; }"],
      ["a bare keyword at the end of an edge", "digraph { a -> graph; }"],
      ["an unbalanced quote in a label", 'digraph { a -> b [ label = """ ]; }'],
      ["an unbalanced quote in a name", 'digraph { a"b; }'],
    ]) {
      it(`refuses ${kind}`, function () {
        assert.throws(() => parseDot(graphviz, dot), "syntax error");
      });
    }

    it("reads an unquoted name with a space as two nodes, without an error", function () {
      assert.deepEqual(names("digraph { q 1; }"), ["q", "1"]);
    });
  });
});
