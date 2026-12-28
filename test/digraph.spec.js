/**
 * generateDigraph(): one group of tests for each case in fixtures/digraph/. The files there are the
 * only list of the cases. A case is two files with the same name:
 *
 *   machines/<name>.json  the input: `definition` is what createFSA gets. When the drawing leaves
 *                         something out or splits a transition, `drawn` is what it shows instead.
 *   drawings/<name>.dot   the expected output: the exact text of the drawing
 *
 * The first test compares the two files without the library. So a drawing that was recorded from a
 * library with a defect does not pass.
 */
import { Graphviz } from "@hpcc-js/wasm-graphviz";
import { assert } from "chai";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { createFSA } from "../src/modules";
import { fixtureNames } from "./helpers/fixtureNames.js";
import { readDot } from "./helpers/readDot.js";

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "digraph");

const cases = fixtureNames(FIXTURES, { machines: ".json", drawings: ".dot" }).map((name) => {
  const { about, definition, drawn = definition } = JSON.parse(readFileSync(join(FIXTURES, "machines", `${name}.json`), "utf8"));
  return { name, about, definition, drawn, dot: readFileSync(join(FIXTURES, "drawings", `${name}.dot`), "utf8") };
});

const build = ({ states, alphabet, transitions, start, accepts }) => createFSA(states, alphabet, transitions, start, accepts);

// Everything the getters expose, by name, in the order the automaton holds it
const snapshot = (fsa) => ({
  states: [...fsa.getStates()].map((state) => state.name),
  alphabet: [...fsa.getAlphabet().sigma],
  transitions: [...fsa.getTFunc()].map((t) => [t.origin.name, t.input, t.dest.name]),
  start: fsa.getStartState().name,
  accepts: [...fsa.getAcceptStates()].map((state) => state.name),
});

// Runs fn and returns what it printed through console
function printedBy(fn) {
  const printed = [];
  const original = { log: console.log, warn: console.warn, error: console.error };
  for (const method of Object.keys(original)) console[method] = (...args) => printed.push([method, ...args]);
  try {
    fn();
  } finally {
    Object.assign(console, original);
  }
  return printed;
}

describe("generateDigraph()", function () {
  let graphviz;

  before(async function () {
    this.timeout(20000);
    graphviz = await Graphviz.load();
  });

  for (const { name, about, definition, drawn, dot } of cases) {
    describe(`${name}: ${about}`, function () {
      it("has a drawing file that shows the machine in its machine file, as Graphviz reads it", function () {
        const read = readDot(graphviz, dot);

        assert.sameMembers(read.states, drawn.states);
        assert.equal(read.states.length, drawn.states.length, "a state is drawn twice");
        assert.equal(read.start, drawn.start);
        assert.sameMembers(read.accepts, drawn.accepts);
        assert.sameDeepMembers(read.transitions, drawn.transitions);
        assert.equal(read.transitions.length, drawn.transitions.length, "a transition is drawn twice");
      });

      it("returns the text of the drawing file, byte for byte", function () {
        assert.equal(build(definition).generateDigraph(), dot);
      });

      it("leaves the machine as it was, prints nothing, and returns the same text again", function () {
        const fsa = build(definition);
        const before = snapshot(fsa);

        let first;
        const printed = printedBy(() => {
          first = fsa.generateDigraph();
        });

        assert.deepEqual(snapshot(fsa), before);
        assert.isEmpty(printed);
        assert.equal(fsa.generateDigraph(), first);
      });
    });
  }

  it("rejects numbers where a symbol must be a string", function () {
    assert.throws(
      () =>
        createFSA(
          ["p"],
          [1, 2],
          [
            { from: "p", to: "p", input: 1 },
            { from: "p", to: "p", input: 2 },
          ],
          "p",
          []
        ),
      TypeError
    );
  });

  it("draws a chain of 20,000 states without overflowing the call stack", function () {
    this.timeout(30000);
    const count = 20000;
    const states = Array.from({ length: count }, (_, i) => `s${i}`);
    const transitions = states.map((from, i) => ({ from, to: states[Math.min(i + 1, count - 1)], input: "a" }));
    const dot = createFSA(states, ["a"], transitions, "s0", [states[count - 1]]).generateDigraph();

    assert.include(dot, `s${count - 2} -> s${count - 1} [ label = "a" ];`);
    assert.include(dot, `s${count - 1} [shape = doublecircle];`);
    assert.equal(dot.split("\n").length, 2 * count + 7);
  });
});
