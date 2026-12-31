/**
 * generateDigraph(): what a drawing has to be is listed in src/utils/Digraph.ts. There is one group of
 * tests for each case in fixtures/digraph/. The files there are the only list of the cases. A case is
 * two files with the same name:
 *
 *   machines/<name>.json  the input: `definition` is what createFSA gets. When the drawing leaves
 *                         something out or splits a transition, `drawn` is what it shows instead.
 *   drawings/<name>.dot   the expected output: the exact text of the drawing
 *
 * The first test compares the two files without the library. So a drawing that was recorded from a
 * library with a defect does not pass.
 *
 * The drawings that readDot() has to refuse are in fixtures/digraph-refused/, see digraph-reader.spec.js.
 */
import { Graphviz } from "@hpcc-js/wasm-graphviz";
import { assert } from "chai";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { createFSA } from "../src/modules";
import { fixtureNames } from "./helpers/fixtureNames.js";
import { readDot } from "./helpers/readDot.js";
import { readPicture } from "./helpers/readPicture.js";
import { requireFields } from "./helpers/requireFields.js";
import { assertSameMachine } from "./helpers/sameMachine.js";

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "digraph");

const cases = fixtureNames(FIXTURES, { machines: ".json", drawings: ".dot" }).map((name) => {
  const file = `machines/${name}.json`;
  const content = JSON.parse(readFileSync(join(FIXTURES, file), "utf8"));
  const { about, definition, drawn = definition } = requireFields(content, file, ["about", "definition"], ["drawn"]);
  requireFields(definition, `${file}: definition`, ["states", "alphabet", "transitions", "start", "accepts"]);
  requireFields(drawn, `${file}: drawn`, ["states", "transitions", "start", "accepts"], ["alphabet"]);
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
        assertSameMachine(readDot(graphviz, dot), drawn);
      });

      it("shows round states, and every name and symbol as it is, in the finished picture", function () {
        const { states, accepts, symbols } = readPicture(graphviz, dot);
        assert.sameMembers(states, drawn.states);
        assert.sameMembers(accepts, drawn.accepts);
        assert.sameMembers(
          symbols,
          drawn.transitions.map(({ input }) => input)
        );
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

  it("draws every state and transition of a machine with 1,000 states and crossing transitions", function () {
    this.timeout(30000);
    const states = Array.from({ length: 1000 }, (_, i) => `s${i}`);
    const transitions = states.flatMap((from, i) => [
      { from, to: states[(i + 1) % 1000], input: "a" },
      { from, to: states[(i * 7 + 3) % 1000], input: "b" },
    ]);
    const definition = { states, alphabet: ["a", "b"], transitions, start: "s0", accepts: ["s1", "s500", "s999"] };

    assertSameMachine(readDot(graphviz, build(definition).generateDigraph()), definition);
  });

  it("draws a chain of 20,000 states without overflowing the call stack", function () {
    this.timeout(30000);
    const states = Array.from({ length: 20000 }, (_, i) => `s${i}`);
    const transitions = states.map((from, i) => ({ from, to: states[Math.min(i + 1, 19999)], input: "a" }));
    const definition = { states, alphabet: ["a"], transitions, start: "s0", accepts: ["s19999"] };

    assertSameMachine(readDot(graphviz, build(definition).generateDigraph()), definition);
  });
});
