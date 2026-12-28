import { DFA, NFA } from "../src/automata";
import { tableOf } from "../src/automata/DFA";
import { Alphabet, NFATransition, State, Transition } from "../src/components";
import { ErrorCode } from "../src/constants/errors";
import { count, duplicates, instanceOf, isSubsetOf, isSupersetOf } from "../src/globals/globals";
import { dfaDestination, nfaDestinations, workspaceFor } from "../src/utils/TransitionLookup";

import { assert, expect } from "chai";

describe("steps and helpers", function () {
  let q1, q2, q3;
  let t1, t2, t3, t4;
  let nt1, nt2, nt3, nt4;
  let states, alphabet, accepts, transitions, n_transitions, dfa, nfa;

  before(function () {
    q1 = new State("q1");
    q2 = new State("q2");
    q3 = new State("q3");

    states = new Set([q1, q2]);
    alphabet = new Alphabet("ab");
    accepts = new Set([q2]);

    t1 = new Transition(q1, q1, "a");
    t2 = new Transition(q1, q2, "b");
    t3 = new Transition(q2, q1, "a");
    t4 = new Transition(q2, q2, "b");

    nt1 = new NFATransition(q1, [q1], "a");
    nt2 = new NFATransition(q1, [q2, q1], "b");
    nt3 = new NFATransition(q2, [q1], "a");
    nt4 = new NFATransition(q2, [q2], "b");

    transitions = new Set([t1, t2, t3, t4]);
    n_transitions = new Set([nt1, nt2, nt3, nt4]);
    dfa = new DFA(states, alphabet, transitions, q1, accepts);
    nfa = new NFA(states, new Alphabet("ab"), n_transitions, q1, accepts);
  });

  describe("dfaDestination", function () {
    it("Should process DFA input", function () {
      assert(dfaDestination(tableOf(dfa), q1, "b") === q2);
    });

    it("Should reject invalid input char", function () {
      expect(() => dfaDestination(tableOf(dfa), q1, "x")).to.throw(ErrorCode.INVALID_INPUT_CHAR);
    });

    it("Should reject invalid state", function () {
      expect(() => dfaDestination(tableOf(dfa), q3, "a")).to.throw(ErrorCode.INPUT_STATE_NOT_FOUND);
    });

    it("Should reject missing transition path", function () {
      const mockDfa = {
        getType: () => "DFA",
        getAlphabet: () => alphabet,
        getStates: () => new Set([q1]),
        getTFunc: () => new Set(),
      };
      expect(() => dfaDestination(tableOf(mockDfa), q1, "a")).to.throw(ErrorCode.INVALID_TRANSITION_OBJECT);
    });
  });

  describe("nfaDestinations", function () {
    function stepNfa(machine, states, symbol) {
      const table = tableOf(machine);
      return nfaDestinations(table, states, symbol, workspaceFor(table));
    }

    it("Should process NFA input", function () {
      const expected = new Set([q1, q2]);
      const fromOne = stepNfa(nfa, [q1], "b");
      const fromBoth = stepNfa(nfa, [q1, q2], "b");
      assert(isSubsetOf(fromOne, expected) && isSupersetOf(fromOne, expected));
      assert(isSubsetOf(fromBoth, expected) && isSupersetOf(fromBoth, expected));
    });

    it("Should reject invalid input char", function () {
      expect(() => stepNfa(nfa, [q1], "x")).to.throw(ErrorCode.INVALID_INPUT_CHAR);
    });

    it("Should return empty set when no transition exists", function () {
      const simpleNfa = new NFA(new Set([q1]), new Alphabet("ab"), new Set([new NFATransition(q1, [q1], "a")]), q1, new Set());
      assert(stepNfa(simpleNfa, [q1], "b").size === 0);
    });
  });

  describe("globals helpers", function () {
    it("Should evaluate isSupersetOf", function () {
      const superset = new Set([q1, q2, q3]);
      const subset = new Set([q1, q2]);
      assert(isSupersetOf(superset, subset) === true);
      assert(isSupersetOf(subset, superset) === false);
    });

    it("Should evaluate count and duplicates", function () {
      assert.deepEqual(count(["a", "b", "a"]), { a: 2, b: 1 });
      assert.deepEqual(duplicates({ a: 2, b: 1 }), ["a"]);
    });

    it("Should fall back to constructor name in instanceOf", function () {
      const NFANameOnly = class NFA {};
      const mockNfa = new NFANameOnly();
      assert(instanceOf(NFA, mockNfa) === true);
    });

    it("Should return true for real class instances in instanceOf", function () {
      assert(instanceOf(NFA, nfa) === true);
      assert(instanceOf(DFA, dfa) === true);
    });

    it("Should return false for wrong class in instanceOf", function () {
      // DFA is not an NFA (NFA extends DFA, not the reverse)
      assert(instanceOf(NFA, dfa) === false);
      // An unrelated object (State) is neither a DFA nor NFA
      assert(instanceOf(DFA, q1) === false);
      assert(instanceOf(NFA, q1) === false);
    });

    it("Should return false for nullish and primitive values in instanceOf", function () {
      assert(instanceOf(NFA, null) === false);
      assert(instanceOf(NFA, undefined) === false);
      assert(instanceOf(NFA, "string") === false);
      assert(instanceOf(NFA, 42) === false);
    });

    it("Should return false when instanceOf check throws (hostile proxy)", function () {
      const proxy = new Proxy(
        {},
        {
          getPrototypeOf() {
            throw new Error("boom");
          },
        }
      );
      assert(instanceOf(NFA, proxy) === false);
    });
  });
});
