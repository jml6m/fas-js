/**
 * assertSameMachine(): the comparison behind the digraph tests, on definitions written here by hand.
 */
import { assert } from "chai";

import { assertSameMachine } from "./helpers/sameMachine.js";

const machine = {
  states: ["p", "q"],
  start: "p",
  accepts: ["p", "q"],
  transitions: [
    { from: "p", to: "q", input: "a" },
    { from: "q", to: "p", input: "" },
  ],
};
const [first, second] = machine.transitions;

describe("assertSameMachine()", function () {
  /*
   * Two definitions are the same when all of these hold:
   *
   * - States: the same names, each listed the same number of times.
   * - Start state: the same name.
   * - Accept states: the same names, each listed the same number of times.
   * - Transitions: the same combinations of `from`, `to` and `input`, each listed the same number of
   *   times. An `input` of "" is an ε-transition and is compared like any other symbol.
   *
   * The order makes no difference, neither in the lists nor of the three keys of a transition.
   *
   * Everything is compared as text. A machine with renamed states is a different machine here, even
   * when it accepts the same words. The alphabet isn't compared, because a drawing doesn't show it.
   */
  it("passes for the same parts in another order", function () {
    assertSameMachine({ transitions: [{ input: "", to: "p", from: "q" }, first], accepts: ["q", "p"], start: "p", states: ["q", "p"] }, machine);
  });

  for (const [difference, part, change] of [
    ["a missing state", "states", { states: ["p"] }],
    ["an extra state", "states", { states: ["p", "q", "r"] }],
    ["a state listed twice", "states", { states: ["p", "q", "q"] }],
    ["another start state", "start state", { start: "q" }],
    ["a missing accept state", "accept states", { accepts: ["p"] }],
    ["an accept state listed twice", "accept states", { accepts: ["p", "q", "q"] }],
    ["a missing transition", "transitions", { transitions: [first] }],
    ["a transition listed twice", "transitions", { transitions: [first, second, second] }],
    ["a transition from another state", "transitions", { transitions: [{ ...first, from: "q" }, second] }],
    ["a transition to another state", "transitions", { transitions: [{ ...first, to: "p" }, second] }],
    ["a transition on another symbol", "transitions", { transitions: [{ ...first, input: "b" }, second] }],
  ]) {
    it(`fails for ${difference}, on either side`, function () {
      assert.throws(() => assertSameMachine({ ...machine, ...change }, machine), new RegExp(`^${part}: `));
      assert.throws(() => assertSameMachine(machine, { ...machine, ...change }), new RegExp(`^${part}: `));
    });
  }
});
