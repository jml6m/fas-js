import { assert } from "chai";

const sorted = (names) => [...names].sort();
const sortedTransitions = (transitions) => sorted(transitions.map(({ from, to, input }) => JSON.stringify({ from, to, input })));

/**
 * Passes when two machine definitions are the same. What is compared, and what isn't, is described
 * at the first test in same-machine.spec.js.
 *
 * The definitions are plain objects, never automata: the tests compare what the library returns with
 * this, so nothing here may come from the library.
 */
export function assertSameMachine(actual, expected) {
  assert.deepEqual(sorted(actual.states), sorted(expected.states), "states");
  assert.equal(actual.start, expected.start, "start state");
  assert.deepEqual(sorted(actual.accepts), sorted(expected.accepts), "accept states");
  assert.deepEqual(sortedTransitions(actual.transitions), sortedTransitions(expected.transitions), "transitions");
}
