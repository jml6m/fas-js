/** What the `logging` argument prints: the states before and after each symbol. */
import { ErrorCode } from "../src/constants/errors";
import { RegularLanguage } from "../src/languages/RegularLanguage";
import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";

import { assert } from "chai";
import { format } from "node:util";

const dfa = createFSA(
  ["even", "odd"],
  "ab",
  [
    { from: "even", to: "odd", input: "a" },
    { from: "even", to: "even", input: "b" },
    { from: "odd", to: "even", input: "a" },
    { from: "odd", to: "odd", input: "b" },
  ],
  "even",
  "odd"
);
const nfa = createFSA(
  ["q0", "q1", "q2"],
  "ab",
  [
    { from: "q0", to: "q2,q0", input: "a" },
    { from: "q0", to: "q1", input: "" },
    { from: "q1", to: "q1", input: "b" },
  ],
  "q0",
  "q2"
);

/** The lines that `call` prints. An error it throws is the last one. */
function printed(call) {
  const lines = [];
  const { log } = console;
  console.log = (...values) => lines.push(format(...values));
  try {
    call();
  } catch (error) {
    lines.push(error.message);
  } finally {
    console.log = log;
  }
  return lines;
}

const EVEN = `'{"name":"even"}'`;
const ODD = `'{"name":"odd"}'`;
const START = `'[{"name":"q0"}]'`;
const CLOSED = `'[{"name":"q0"},{"name":"q1"}]'`;
const ALL = `'[{"name":"q0"},{"name":"q1"},{"name":"q2"}]'`;

describe("logging", function () {
  it("prints nothing unless it is asked for", function () {
    assert.isEmpty(printed(() => simulateFSA("ab", dfa)));
    assert.isEmpty(printed(() => simulateFSA("ab", nfa)));
    assert.isEmpty(printed(() => stepOnceFSA("a", "q0", nfa)));
    assert.isEmpty(printed(() => RegularLanguage.fromAutomaton(nfa).contains("ab")));
  });

  for (const [name, machine, word, steps, end] of [
    ["an accepted word on a DFA", dfa, "ba", [`${EVEN} x 'b' -> ${EVEN}`, `${EVEN} x 'a' -> ${ODD}`], "Input Accepted!"],
    ["the empty word on a DFA", dfa, "", [], "Input Rejected!"],
    ["an accepted word on an NFA", nfa, "aa", [`${START} x 'a' -> ${ALL}`, `${ALL} x 'a' -> ${ALL}`], "Input Accepted!"],
    ["a rejected word on an NFA", nfa, "ab", [`${START} x 'a' -> ${ALL}`, `${ALL} x 'b' -> '[{"name":"q1"}]'`], "Input Rejected!"],
    ["the empty word on an NFA", nfa, "", [`${START} x '' -> ${CLOSED}`], "Input Rejected!"],
  ]) {
    it(`prints every step of ${name}`, function () {
      assert.deepEqual(
        printed(() => simulateFSA(word, machine, true)),
        [`Beginning ${machine.getType()} Simulation`, "Input Processing Started", ...steps, "Input Processing Ended", end]
      );
    });
  }

  it("prints the steps before a symbol that is not in the alphabet", function () {
    assert.deepEqual(
      printed(() => simulateFSA("ax", dfa, true)),
      ["Beginning DFA Simulation", "Input Processing Started", `${EVEN} x 'a' -> ${ODD}`, ErrorCode.INVALID_INPUT_CHAR]
    );
    assert.deepEqual(
      printed(() => simulateFSA("ax", nfa, true)),
      ["Beginning NFA Simulation", "Input Processing Started", `${START} x 'a' -> ${ALL}`, ErrorCode.INVALID_INPUT_CHAR]
    );
  });

  for (const [name, machine, from, step] of [
    ["one state of a DFA", dfa, "odd", `${ODD} x 'a' -> ${EVEN}`],
    ["one state of an NFA", nfa, "q0", `'{"name":"q0"}' x 'a' -> ${ALL}`],
    ["a list of states, in the order they were declared", nfa, ["q1", "q0"], `${CLOSED} x 'a' -> ${ALL}`],
  ]) {
    it(`prints a single step from ${name}`, function () {
      assert.deepEqual(
        printed(() => stepOnceFSA("a", from, machine, true)),
        ["Input Processing Started", step, "Input Processing Ended"]
      );
    });
  }
});
