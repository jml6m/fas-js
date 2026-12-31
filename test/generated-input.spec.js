/**
 * Rules that hold for any input, tested with fast-check on input it generates. A failure shows the
 * smallest input that still fails, and a seed and a path. To run it again, add both to the options of
 * the failing property: `{ ...RUNS, seed, path }`. A defect that is found gets a test of its own.
 *
 * `npm test` generates the same input every time, so a check never fails by chance. With RANDOM_RUNS
 * set to a number, the input is new and there is that much of it for each rule. A release does this.
 */
import { Graphviz } from "@hpcc-js/wasm-graphviz";
import { assert } from "chai";
import * as fc from "fast-check";

import { ErrorCode } from "../src/constants/errors";
import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";
import { anyArgument, anyTransitions, machine } from "./helpers/generatedMachines.js";
import { statesAfter } from "./helpers/pathSearch.js";
import { readDot } from "./helpers/readDot.js";
import { assertSameMachine } from "./helpers/sameMachine.js";

const { RANDOM_RUNS } = process.env;
const RUNS = RANDOM_RUNS ? { numRuns: Number(RANDOM_RUNS) } : { seed: 20261230, numRuns: 1000 };

/** Every property of the built-in objects the library uses. */
function builtIns() {
  const objects = [Object, Array, String, Map, Set, Uint32Array, Function, Error, TypeError].flatMap((type) => [type, type.prototype]);
  return objects.map((object) => Object.entries(Object.getOwnPropertyDescriptors(object)).map(([name, { value }]) => [name, value]));
}

// Before the library runs for the first time
const BUILT_INS = builtIns();

const build = ({ states, alphabet, transitions, start, accepts }) => createFSA(states, alphabet, transitions, start, accepts);

const LOOP = ["p", "q"].flatMap((from) => ["0", "1"].map((input) => ({ from, to: input === "0" ? "p" : "q", input })));
const DFA = createFSA(["p", "q"], "01", LOOP, "p", ["q"]);
const NFA = createFSA(["p", "q"], "01", [...LOOP, { from: "p", to: "q", input: "" }], "p", ["q"]);
const answers = () => [DFA, NFA].map((fsa) => [fsa.generateDigraph(), simulateFSA("01", fsa, false, true), stepOnceFSA("1", "p", fsa)]);

/** How a TypeError names the values that can be wrong: the arguments, what is in them, and the fields of a transition. */
function namesOf(args) {
  const values = args.flatMap((arg) => [arg, ...(Array.isArray(arg) ? Array.from(arg) : [])]);
  const fields = values.flatMap((value) => (value !== null && typeof value === "object" ? [value.from, value.to, value.input] : []));
  return new Set(
    [...values, ...fields].map((value) =>
      typeof value === "function" ? "[object Function]" : value !== null && typeof value === "object" ? "[object Object]" : String(value)
    )
  );
}

/** Calls fn, and checks how it ends and that nothing else changed. `isResult` says which results are documented. */
function assertDocumented(fn, args, isResult) {
  const [answersBefore, argsBefore] = [answers(), fc.stringify(args)];
  let result;
  let error;
  try {
    result = fn(...args);
  } catch (thrown) {
    error = thrown;
    assert.instanceOf(error, Error);
    if (error.constructor === TypeError) assert.include([...namesOf(args)], error.message);
    else assert.include(Object.values(ErrorCode), error.message);
  }
  if (!error) assert.isTrue(isResult(result), `returned ${fc.stringify(result)}`);
  assert.deepEqual(builtIns(), BUILT_INS);
  assert.deepEqual(answers(), answersBefore);
  assert.equal(fc.stringify(args), argsBefore);
}

const isName = (value) => typeof value === "string";
const isNames = (value) => Array.isArray(value) && value.every(isName);

describe("generated input", function () {
  this.timeout(RANDOM_RUNS ? 600_000 : 30_000);
  const original = { log: console.log, error: console.error };

  // With `logging`, and for an incomplete DFA, the library prints
  beforeEach(function () {
    console.log = () => {};
    console.error = () => {};
  });
  afterEach(function () {
    Object.assign(console, original);
  });

  describe("any value in any place gives a documented result or error, and changes nothing else", function () {
    const fsa = fc.oneof({ weight: 4, arbitrary: fc.constantFrom(DFA, NFA) }, { weight: 1, arbitrary: anyArgument });

    it("createFSA()", async function () {
      const isMachine = (value) => value !== null && ["DFA", "NFA"].includes(value.getType());
      const args = fc.tuple(anyArgument, anyArgument, anyTransitions, anyArgument, anyArgument);
      await fc.assert(
        fc.property(args, (given) => assertDocumented(createFSA, given, isMachine)),
        RUNS
      );
    });

    it("simulateFSA()", async function () {
      const isAnswer = (value) => typeof value === "boolean" || isName(value) || isNames(value);
      const args = fc.tuple(anyArgument, fsa, anyArgument, anyArgument);
      await fc.assert(
        fc.property(args, (given) => assertDocumented(simulateFSA, given, isAnswer)),
        RUNS
      );
    });

    it("stepOnceFSA()", async function () {
      const args = fc.tuple(anyArgument, anyArgument, fsa, anyArgument);
      await fc.assert(
        fc.property(args, (given) => assertDocumented(stepOnceFSA, given, (value) => isName(value) || isNames(value))),
        RUNS
      );
    });
  });

  describe("any machine", function () {
    let graphviz;

    before(async function () {
      graphviz = await Graphviz.load();
    });

    it("gives the answer for a word that a search for a path gives, in one run and step by step", async function () {
      await fc.assert(
        fc.property(machine, ({ type, definition, word }) => {
          const fsa = build(definition);
          assert.equal(fsa.getType(), type);

          const ends = statesAfter(definition.transitions, definition.start, word);
          const accepting = ends.filter((state) => definition.accepts.includes(state));
          const accepted = accepting.length > 0;
          assert.equal(simulateFSA(word, fsa), accepted);
          // An NFA that accepts returns only the accept states
          assert.sameMembers([simulateFSA(word, fsa, false, true)].flat(), type === "NFA" && accepted ? accepting : ends);

          let current = stepOnceFSA("", definition.start, fsa);
          for (const symbol of word) current = stepOnceFSA(symbol, current, fsa);
          assert.sameMembers([current].flat(), ends);
        }),
        RUNS
      );
    });

    it("is drawn as the same machine", async function () {
      await fc.assert(
        fc.property(machine, ({ definition, drawn }) => {
          assertSameMachine(readDot(graphviz, build(definition).generateDigraph()), { ...definition, transitions: drawn });
        }),
        RUNS
      );
    });
  });
});
